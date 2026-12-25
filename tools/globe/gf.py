import numpy as np
def _g(n,s):
    f=np.fft.rfftfreq(n); return np.exp(-2*(np.pi*f*s)**2).astype(np.float32)
def gaussian_filter1d(a,s,axis=0,mode='wrap'):
    n=a.shape[axis]; g=_g(n,s); sh=[1]*a.ndim; sh[axis]=len(g)
    return np.fft.irfft(np.fft.rfft(a,axis=axis)*g.reshape(sh),n,axis=axis).astype(np.float32)
def gaussian_filter(a,s,mode=None):
    a=gaussian_filter1d(a,s,1); p=int(4*s)+2
    a=np.pad(a,((p,p),(0,0)),'edge'); return gaussian_filter1d(a,s,0)[p:-p]
