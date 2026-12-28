#!/usr/bin/env python3
"""Convertit les deux réseaux de MediaPipe (Google, licence Apache 2.0) en un seul fichier lu par Lib/Visage/Reseau.cs.
Usage : python visage_modele.py face_landmarker.task visage.bin   (pip install tflite numpy) ; le résultat va dans desktop/MesPremiersJeux/Visage
Le .task vient de https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
Format (petit-boutiste) : « EYZV », puis pour chaque réseau : nombre de tenseurs, [dimensions, données flottantes 16 bits ou rien], entrée, sorties, opérations."""
import sys, struct, zipfile, numpy as np, tflite
N = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}
GENRES = ['CONV_2D', 'DEPTHWISE_CONV_2D', 'PRELU', 'RELU', 'ADD', 'MAX_POOL_2D', 'PAD', 'RESHAPE', 'CONCATENATION', 'LOGISTIC']
def reseau(b):
    m = tflite.Model.GetRootAsModel(b, 0); g = m.Subgraphs(0); o = bytearray()
    T = lambda i: g.Tensors(i)
    dim = lambda i: [int(x) for x in T(i).ShapeAsNumpy()] if T(i).ShapeLength() else [1]
    TYPES = {tflite.TensorType.FLOAT16: np.float16, tflite.TensorType.FLOAT32: np.float32, tflite.TensorType.INT32: np.int32}
    def donnees(i):
        t = T(i); bu = m.Buffers(t.Buffer())
        if bu.DataLength() == 0: return None
        return bu.DataAsNumpy().tobytes() if t.Type() not in TYPES else np.frombuffer(bu.DataAsNumpy().tobytes(), TYPES[t.Type()])
    alias = {}; ops = []
    for k in range(g.OperatorsLength()):
        op = g.Operators(k); c = m.OperatorCodes(op.OpcodeIndex()); genre = N[max(c.BuiltinCode(), c.DeprecatedBuiltinCode())]
        e = [int(op.Inputs(j)) for j in range(op.InputsLength())]; s = int(op.Outputs(0))
        if genre == 'DEQUANTIZE': alias[s] = e[0]; continue
        e = [alias.get(x, x) for x in e]; a = [1, 1, 0, 0, 0, 0]   # pas x, pas y, remplissage SAME, activation RELU, taille x, taille y
        tab = op.BuiltinOptions()
        if genre in ('CONV_2D', 'DEPTHWISE_CONV_2D', 'MAX_POOL_2D'):
            q = {'CONV_2D': tflite.Conv2DOptions, 'DEPTHWISE_CONV_2D': tflite.DepthwiseConv2DOptions, 'MAX_POOL_2D': tflite.Pool2DOptions}[genre](); q.Init(tab.Bytes, tab.Pos)
            a[0], a[1] = q.StrideW(), q.StrideH(); a[2] = int(q.Padding() == tflite.Padding.SAME); a[3] = q.FusedActivationFunction()
            if genre == 'MAX_POOL_2D': a[4], a[5] = q.FilterWidth(), q.FilterHeight()
            assert a[3] in (0, 1), a[3]
        if genre == 'ADD':
            q = tflite.AddOptions(); q.Init(tab.Bytes, tab.Pos); a[3] = q.FusedActivationFunction(); assert a[3] in (0, 1)
        if genre == 'PAD':
            p = donnees(e[1]).reshape(-1, 2); a = [int(p[1][0]), int(p[1][1]), int(p[2][0]), int(p[2][1]), int(p[3][0]), int(p[3][1])]; e = e[:1]
        if genre == 'RESHAPE': e = e[:1]
        ops.append((GENRES.index(genre), a, e, s))
    utiles = sorted({x for _, _, e, s in ops for x in e + [s]} | {int(g.Inputs(0))}); num = {x: i for i, x in enumerate(utiles)}
    o += struct.pack('<i', len(utiles))
    for x in utiles:
        d = dim(x); o += struct.pack('<i', len(d)) + struct.pack(f'<{len(d)}i', *d); v = donnees(x)
        if v is None: o += struct.pack('<i', 0)
        else: v = v.astype(np.float16); o += struct.pack('<i', v.size) + v.tobytes()
    o += struct.pack('<i', num[int(g.Inputs(0))]) + struct.pack('<i', g.OutputsLength())
    for j in range(g.OutputsLength()): o += struct.pack('<i', num[int(g.Outputs(j))])
    o += struct.pack('<i', len(ops))
    for genre, a, e, s in ops: o += struct.pack('<7i', genre, *a) + struct.pack('<i', len(e)) + struct.pack(f'<{len(e)}i', *[num[x] for x in e]) + struct.pack('<i', num[s])
    return bytes(o)
z = zipfile.ZipFile(sys.argv[1]); d = b'EYZV' + reseau(z.read('face_detector.tflite')) + reseau(z.read('face_landmarks_detector.tflite'))
open(sys.argv[2], 'wb').write(d); print(len(d), 'octets')
