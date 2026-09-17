# -*- coding: utf-8 -*-
STR6=['e','B','G','D','A','E']; STR4=['G','D','A','E']
IND='    '
R8=['1','&','2','&','3','&','4','&']
R16=['1','e','&','a','2','e','&','a','3','e','&','a','4','e','&','a']

def ruler(labels, indent=IND, spb=None):
    spb=spb or len(labels)
    out=indent+'  '
    for i,x in enumerate(labels):
        if i and i%spb==0: out+=' '
        out+=' '+x
    return out

def marks(items=None, indent=IND, spb=99):
    row=list(' '*100)
    for step,txt in items:
        col=len(indent)+2+2*step+(step//spb)+1
        for i,ch in enumerate(txt): row[col+i]=ch
    return ''.join(row).rstrip()

def block(voices, steps, strings=STR6, indent=IND, bars=1):
    out=[]
    for s in strings:
        v=voices.get(s,[None]*(steps*bars))
        cells=[]
        for i,f in enumerate(v):
            if i and i%steps==0: cells.append('|')
            cells.append('-'+(str(f) if f is not None else '-'))
        out.append(indent+s+'|'+''.join(cells)+'|')
    return out

SH={'D':[2,3,2,0,None,None],'Dadd9':[0,3,2,0,None,None],'DM7':[2,2,2,0,None,None],
    'D/C#':[2,3,2,0,4,None],'Em':[0,0,0,2,2,0],'F#m':[2,2,2,4,4,2],
    'G':[3,0,0,0,2,3],'GM7':[2,0,0,0,None,3],'G/F#':[3,0,0,0,None,2],
    'A':[0,2,2,2,0,None],'Bm':[2,3,4,4,2,None],'Bm7':[2,0,2,0,2,None],
    'C':[0,1,0,2,3,None]}
def rows(name, steps, mask=None):
    if mask is None: mask=[True]*steps
    return {s:[(f if m else None) for m in mask] for s,f in zip(STR6,SH[name])}
def merge(*vs):
    o={}
    for v in vs:
        for k,val in v.items(): o.setdefault(k,[]).extend(val)
    return o
def b4(voices, steps, bars=1): return block(voices, steps, STR4, IND, bars)

L=[]; A=L.append
A('  【1】 Dadd9 アルペジオ  ／ イントロ1（1〜4小節）・1小節ぶんを4回')
A('')
A(ruler(R8)); A(IND+'Dadd9')
for l in block({'e':[None]*3+[0]+[None]*3+[0],'B':[None,None,3,None,None,None,3,None],
                'G':[None,2]+[None]*3+[2,None,None],'D':[0]+[None]*3+[0]+[None]*3},8): A(l)
A('')
A('  【2】 G を8分で刻む  ／ イントロ2（5〜7、13〜16小節）')
A('')
A(ruler(R8)); A(IND+'G')
for l in block(rows('G',8),8): A(l)
A('')
A('  【3】 8小節目  GM7 → G/F# → D → C')
A('       実測ベースは G G G / F# F# F# / D / C の 3+3+1+1 割り')
A('')
A(ruler(R8)); A(marks([(0,'GM7'),(3,'G/F#'),(6,'D'),(7,'C')]))
for l in block(merge(rows('GM7',3),rows('G/F#',3),rows('D',1),rows('C',1)),8): A(l)
A('')
A('  【4】 ブレイク（19〜26小節）のアルペジオ  ※このセクションは推定')
A('')
A(ruler(R8)); A(marks([(0,'Bm7')]))
for l in block({'e':[None]*3+[2]+[None]*3+[2],'B':[None,None,0,None,None,None,0,None],
                'G':[None,2]+[None]*3+[2,None,None],'D':[0]+[None]*3+[0]+[None]*3,
                'A':[2]+[None]*7},8): A(l)
A('')
A(ruler(R8)); A(marks([(0,'GM7')]))
for l in block({'e':[None]*3+[2]+[None]*3+[2],'B':[None,None,0,None,None,None,0,None],
                'G':[None,0]+[None]*3+[0,None,None],'D':[0]+[None]*3+[0]+[None]*3,
                'E':[3]+[None]*7},8): A(l)
A('')
A('  【5】 Aセクション（27〜42小節）の基本ストローク')
A('       d = ダウン、u = アップ。1 と 2 と 4 がダウン、2& 3& 4& がアップ')
A('')
m8=[True,False,False,False, True,False,True,False, False,False,True,False, True,False,True,False]
A(ruler(R16)); A(marks([(0,'d'),(4,'d'),(6,'u'),(10,'u'),(12,'d'),(14,'u')])); A(marks([(0,'D')]))
for l in block(rows('D',16,m8),16): A(l)
A('')
A('       同じパターンのまま Bm → A → G → F#m → Em に持ち替える')
A('       （押さえ方は「3. 使用コード」を参照）')
A('')
A('  【6】 サビ（61〜76小節）  16分を混ぜて押し切る')
A('')
m16=[True,False,True,True]*4
A(ruler(R16)); A(marks([(0,'d'),(2,'d'),(3,'u'),(4,'d'),(6,'d'),(7,'u'),(8,'d'),(10,'d'),(11,'u'),(12,'d'),(14,'d'),(15,'u')])); A(marks([(0,'D')]))
for l in block(rows('D',16,m16),16): A(l)
A('')
A('  【7】 D/C#  ／ Bセクション 44・52小節。5弦4フレットの C# を鳴らす')
A('')
A(ruler(R8)); A(IND+'D/C#')
for l in block(rows('D/C#',8),8): A(l)
A('')
A('  【8】 間奏（105〜112小節）  F#m と G を1小節ずつ、4回くり返す')
A('')
A(ruler(R8)); A(marks([(0,'F#m')]))
for l in block(rows('F#m',8),8): A(l)
A('')
A(ruler(R8)); A(marks([(0,'G')]))
for l in block(rows('G',8),8): A(l)
A('')
A('  【9】 アウトロ  169〜170小節の C、171〜172小節の D で終止')
A('')
A(ruler(R8)); A(marks([(0,'C')]))
for l in block(rows('C',8),8): A(l)
A('')
A(ruler(R8)); A(marks([(0,'D  ← 最後は伸ばす')]))
v=rows('D',1)
for k in v: v[k]=v[k]+[None]*7
for l in block(v,8): A(l)
open('blocks_guitar.txt','w',encoding='utf-8').write('\n'.join(L))
print('\n'.join(L[:60]))

B=[]; AB=B.append
AB('  【B1】 Aセクション／サビ  D → Bm → A → G （各2小節、8分刻み）')
AB('        すべて開放弦まわり。Dキーの王道ポジション')
AB('')
for nm,voice in [('D  (2小節)',{'D':[0]*16}),('Bm (2小節)',{'A':[2]*16}),
                 ('A  (2小節)',{'A':[0]*16}),('G  (2小節)',{'E':[3]*16})]:
    AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,nm)]))
    for l in b4(voice,8,bars=2): AB(l)
    AB('')
AB('  【B2】 Aセクション後半 35〜42小節')
AB('        39小節と42小節の8拍目に経過音が入る（実測）')
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'F#m (35)'),(8,'G (36)')]))
for l in b4({'E':[2]*8+[3]*8},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'A (37)'),(8,'A (38) -> ｵｸﾀｰﾌﾞ上へ')]))
for l in b4({'A':[0]*15+[2]},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'Em (39)'),(8,'F#m (40)')]))
for l in b4({'D':[2]*7+[4]+[4]*8},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'G (41)'),(8,'G (42)')]))
for l in b4({'D':[5]*15+[4]},8,bars=2): AB(l)
AB('')
AB('  【B3】 Bセクション頭 43〜46小節  A → D/C# → Bm → F#m')
AB('        44・45小節のベースは 3+3+2 の8分割りで半音ずつうねる')
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'A (43)'),(8,'D/C# (44)')]))
for l in b4({'D':[2]*8+[None]*3+[0]*3+[None]*2,'A':[None]*8+[4]*3+[None]*3+[4]*2},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'Bm (45)'),(8,'F#m (46) -> 1ｵｸﾀｰﾌﾞ下へ')]))
for l in b4({'D':[None]*6+[0]*2+[None]*8,'A':[2]*3+[4]*3+[None]*2+[None]*8,'E':[None]*8+[2]*8},8,bars=2): AB(l)
AB('')
AB('  【B4】 アウトロ 163〜172小節')
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'F#m (163)'),(8,'GM7 (164)')]))
for l in b4({'E':[2]*6+[3]*2+[3]*3+[5]*5},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'A (165)'),(8,'Bm7 (166)')]))
for l in b4({'A':[0]*5+[2]+[4]*2+[4]*6+[2,0]},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'C (169)'),(8,'C (170)')]))
for l in b4({'A':[5]*15+[7]},8,bars=2): AB(l)
AB('')
AB(ruler(R8+R8,spb=8)); AB(marks(spb=8, items=[(0,'D (171)'),(8,'D (172) ← 伸ばす')]))
for l in b4({'D':[0]*8+[0]+[None]*7},8,bars=2): AB(l)
open('blocks_bass.txt','w',encoding='utf-8').write('\n'.join(B))
