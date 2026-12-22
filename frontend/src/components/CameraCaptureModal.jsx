import React, { useEffect, useRef, useState } from 'react';
import { Camera, RotateCcw, Check, X, RefreshCw, Upload } from 'lucide-react';

export default function CameraCaptureModal({ open, onClose, onCapture, isSo = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [capturedUrl, setCapturedUrl] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const attachAndPlay = (stream) => {
    streamRef.current = stream;
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video
        .play()
        .then(() => setStarting(false))
        .catch(() => setStarting(false));
    };
  };

  const startCamera = async (mode = facingMode) => {
    stopStream();
    setCameraError('');
    setStarting(true);

    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStarting(false);
      setCameraError(
        isSo
          ? 'Browser-ka taleefanka wuxuu u baahan yahay HTTPS si live camera loo furo — taabo badhanka hoose si kamaradda taleefanka u furto.'
          : 'Live camera requires HTTPS on mobile — tap the button below to open your phone camera directly.'
      );
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
      } catch {
        // Fallback for PC webcams that reject facingMode constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      attachAndPlay(stream);
    } catch (err) {
      setStarting(false);
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setCameraError(
        denied
          ? isSo
            ? 'Fadlan ogolow (Allow) Camera-ka browser-ka si aad sawir u qaaddo.'
            : 'Camera permission was denied. Please click "Allow" for Camera in your browser.'
          : isSo
          ? 'Camera lama helin ama wuu xiran yahay. Isticmaal badhanka hoose.'
          : 'Could not access live camera. You can use the button below instead.'
      );
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedUrl('');
      setCameraError('');
      setStarting(false);
      return;
    }
    startCamera(facingMode);
    return () => stopStream();
  }, [open, facingMode]);

  if (!open) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const maxWidth = 700;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setCapturedUrl(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setCapturedUrl('');
    startCamera(facingMode);
  };

  const handleUsePhoto = () => {
    if (!capturedUrl) return;
    onCapture(capturedUrl);
    stopStream();
    onClose();
  };

  const handleFallbackFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 700;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        onCapture(canvas.toDataURL('image/jpeg', 0.8));
        onClose();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-sm text-slate-900">
              {isSo ? 'Ka Qaad Sawir (Camera)' : 'Take Fabric Photo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera Stage */}
        <div className="relative bg-slate-950 aspect-[4/3] flex items-center justify-center overflow-hidden">
          {capturedUrl ? (
            <img src={capturedUrl} alt="Captured" className="w-full h-full object-cover" />
          ) : cameraError ? (
            <div className="p-6 text-center text-white space-y-3">
              <Camera className="w-10 h-10 mx-auto text-amber-400 opacity-90" />
              <p className="text-xs text-slate-200 leading-relaxed">{cameraError}</p>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{isSo ? 'Fur Kamaradda Taleefanka' : 'Open Device Camera'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFallbackFile}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onPlaying={() => setStarting(false)}
                className="w-full h-full object-cover"
              />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-white text-xs font-semibold">
                  {isSo ? 'Furaya Camera-ka... (Ogolow Allow)' : 'Opening camera... (Click Allow)'}
                </div>
              )}
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                title={isSo ? 'Beddel Camera-ka' : 'Switch Camera'}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Footer Controls */}
        <div className="p-4 flex items-center justify-between gap-2 bg-slate-50">
          {capturedUrl ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isSo ? 'Ku Celi' : 'Retake'}
              </button>
              <button
                type="button"
                onClick={handleUsePhoto}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {isSo ? 'Isticmaal Sawirkan' : 'Use This Photo'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-semibold cursor-pointer"
              >
                {isSo ? 'Ka noqo' : 'Cancel'}
              </button>
              {!cameraError && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleSnap}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {isSo ? 'Qaad Sawirka' : 'Capture Photo'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
