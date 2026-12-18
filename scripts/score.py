"""Original 15 s cue, 80 bpm. Only uses the Python standard library."""
import math,random,wave,struct,sys
rate=44100
out=[0.0]*(rate*15)
random.seed(70)
def note(start,pitch,secs,amp,soft=False):
    w=math.tau*440*2**((pitch-69)/12)/rate
    p=random.random()
    for k in range(min(int(secs*rate),len(out)-int(start*rate))):
        t=k/rate
        a=(1-math.exp(-t*(3 if soft else 160)))*math.exp(-t*(.54 if soft else 1.7))*min(1,10*(secs-t))
        v=math.sin(w*k+p+0.011*math.sin(t*19))+.33*math.sin(w*k*1.001)+.14*math.sin(w*k*2.003)+.08*math.sin(w*k*3.01)*math.exp(-t*5)
        out[int(start*rate)+k]+=a*v*amp
for i,ch in enumerate([[38,57,61,64,69],[33,52,59,61,64],[42,54,57,61,68],[40,56,59,62,66],[38,57,61,64,69]]):
    for j,k in enumerate(ch):note(i*3+j*.033,k,4.9,.12 if not j else .043,True)
    for j,k in enumerate([1,3,2,4,2,3,1,2][:3 if i==4 else 8]):note(i*3+j*.375,ch[k]+12,2.8,.089 if j%2==0 else .046)
with wave.open(sys.argv[1],'wb') as fp:
    fp.setparams((2,2,rate,0,'NONE','NONE'))
    b=bytearray()
    for i,v in enumerate(out):
        amp=min(1,i/(.25*rate),(len(out)-i)/(1.8*rate))
        b+=struct.pack('<hh',*[int(27000*amp*math.tanh(1.6*(v+.2*out[max(0,i-delay)]))) for delay in (12600,17700)])
    fp.writeframes(b)
