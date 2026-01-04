
import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Repeat, Plus, Trash2, Youtube, Clock, Zap, ExternalLink } from 'lucide-react';
import { LoopSegment } from './types';

const App: React.FC = () => {
  const [url, setUrl] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [videoId, setVideoId] = useState('dQw4w9WgXcQ');
  const [player, setPlayer] = useState<any>(null);
  const [segments, setSegments] = useState<LoopSegment[]>([]);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const [isLooping, setIsLooping] = useState(true);
  const [isTurboMode, setIsTurboMode] = useState(false); // 極速重播：一結束就重播
  const [videoTitle, setVideoTitle] = useState('請貼上網址並點擊載入');

  // 初始化 YouTube IFrame API
  useEffect(() => {
    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

    (window as any).onYouTubeIframeAPIReady = () => {
      loadPlayer(videoId);
    };

    return () => {
      delete (window as any).onYouTubeIframeAPIReady;
    };
  }, []);

  const loadPlayer = (id: string) => {
    if (player) {
      player.loadVideoById(id);
      return;
    }

    const newPlayer = new (window as any).YT.Player('player', {
      height: '100%',
      width: '100%',
      videoId: id,
      playerVars: {
        autoplay: 1,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        iv_load_policy: 3,
        showinfo: 0,
      },
      events: {
        onReady: (event: any) => {
          setPlayer(event.target);
          setVideoTitle(event.target.getVideoData().title);
        },
        onStateChange: (event: any) => {
          // 當影片結束 (State = 0) 且開啟循環時立即重播
          if (event.data === 0 && isLooping) {
            event.target.playVideo();
          }
        }
      }
    });
  };

  const extractVideoId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractVideoId(url);
    if (id) {
      setVideoId(id);
      loadPlayer(id);
    }
  };

  // 循環監控邏輯 (針對自定義片段)
  useEffect(() => {
    const interval = setInterval(() => {
      if (player && isLooping) {
        if (activeSegmentId) {
          const segment = segments.find(s => s.id === activeSegmentId);
          if (segment) {
            const currentTime = player.getCurrentTime();
            if (currentTime >= segment.end || currentTime < segment.start) {
              player.seekTo(segment.start);
            }
          }
        } else if (isTurboMode) {
          // 極速模式：如果接近結尾（例如最後 1 秒），直接跳回開頭，避免廣告或結尾卡頓
          const duration = player.getDuration();
          const currentTime = player.getCurrentTime();
          if (duration > 0 && currentTime >= duration - 0.5) {
            player.seekTo(0);
          }
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, [player, isLooping, activeSegmentId, segments, isTurboMode]);

  const addSegment = () => {
    if (!player) return;
    const currentTime = Math.floor(player.getCurrentTime());
    const newSegment: LoopSegment = {
      id: Date.now().toString(),
      name: `循環點 ${segments.length + 1}`,
      start: currentTime,
      end: currentTime + 5,
    };
    setSegments([...segments, newSegment]);
    setActiveSegmentId(newSegment.id);
    setIsTurboMode(false); // 開啟片段時自動關閉全片極速模式
  };

  const deleteSegment = (id: string) => {
    setSegments(segments.filter(s => s.id !== id));
    if (activeSegmentId === id) setActiveSegmentId(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 flex justify-center">
      <div className="w-full max-w-4xl flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-900/20">
              <Zap className="w-8 h-8 text-white fill-current" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight text-white">YT Turbo Loop</h1>
              <p className="text-slate-500 text-sm font-medium">極速重複觀看自動化工具</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button 
              onClick={() => { setIsTurboMode(false); setActiveSegmentId(null); }}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${!isTurboMode && !activeSegmentId ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
            >
              一般
            </button>
            <button 
              onClick={() => { setIsTurboMode(true); setActiveSegmentId(null); }}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${isTurboMode ? 'bg-red-600 text-white shadow-lg shadow-red-900/30' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Zap className="w-4 h-4" /> 極速模式
            </button>
          </div>
        </header>

        {/* URL Input */}
        <form onSubmit={handleUrlSubmit} className="flex gap-2">
          <div className="relative flex-1 group">
            <Youtube className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-red-500 transition-colors" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all text-slate-100 placeholder:text-slate-600"
              placeholder="貼上 YouTube 影片連結..."
            />
          </div>
          <button type="submit" className="bg-white hover:bg-slate-200 text-black px-8 py-4 rounded-2xl font-bold transition-all active:scale-95 shadow-xl">
            載入影片
          </button>
        </form>

        {/* Main Player Area */}
        <div className="grid grid-cols-1 gap-6">
          <div className="relative aspect-video rounded-3xl overflow-hidden bg-black shadow-2xl border border-slate-800 shadow-red-900/5">
            <div id="player"></div>
            {isTurboMode && (
              <div className="absolute top-4 left-4 bg-red-600/90 backdrop-blur text-white text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                <Zap className="w-3 h-3 fill-current" /> TURBO ACTIVE
              </div>
            )}
          </div>

          <div className="bg-slate-900/40 backdrop-blur border border-slate-800 p-6 rounded-3xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">{videoTitle}</h2>
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Clock className="w-4 h-4" />
                  <span>ID: {videoId}</span>
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsLooping(!isLooping)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${isLooping ? 'bg-green-500 text-black shadow-lg shadow-green-900/20' : 'bg-slate-800 text-slate-400'}`}
                >
                  <Repeat className={`w-5 h-5 ${isLooping ? 'animate-spin-slow' : ''}`} />
                  {isLooping ? '自動重播中' : '重播已停止'}
                </button>
                <button 
                  onClick={addSegment}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-blue-900/20"
                >
                  <Plus className="w-5 h-5" />
                  標記循環點
                </button>
              </div>
            </div>

            {/* Segments List */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest px-2">自定義循環點</h3>
              {segments.length === 0 ? (
                <div className="text-center py-8 bg-slate-950/50 rounded-2xl border border-dashed border-slate-800">
                  <p className="text-slate-500 text-sm">尚未建立片段。點擊「標記循環點」來重複特定區段。</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {segments.map((s) => (
                    <div 
                      key={s.id}
                      onClick={() => { setActiveSegmentId(s.id); setIsTurboMode(false); }}
                      className={`group relative p-4 rounded-2xl border transition-all cursor-pointer overflow-hidden ${activeSegmentId === s.id ? 'bg-red-600 border-red-500 text-white' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <input 
                          type="text" 
                          value={s.name}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const newSegments = segments.map(seg => seg.id === s.id ? {...seg, name: e.target.value} : seg);
                            setSegments(newSegments);
                          }}
                          className="bg-transparent font-black focus:outline-none w-full"
                        />
                        <button 
                          onClick={(e) => { e.stopPropagation(); deleteSegment(s.id); }}
                          className={`p-1.5 rounded-lg transition-colors ${activeSegmentId === s.id ? 'hover:bg-red-700 text-white' : 'hover:bg-slate-800 text-slate-500 hover:text-red-500'}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-60 block mb-1">Start (sec)</label>
                          <input 
                            type="number"
                            value={s.start}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const newSegments = segments.map(seg => seg.id === s.id ? {...seg, start: parseInt(e.target.value) || 0} : seg);
                              setSegments(newSegments);
                            }}
                            className={`w-full bg-black/20 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none ${activeSegmentId === s.id ? 'text-white' : 'text-slate-300'}`}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-60 block mb-1">End (sec)</label>
                          <input 
                            type="number"
                            value={s.end}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const newSegments = segments.map(seg => seg.id === s.id ? {...seg, end: parseInt(e.target.value) || 0} : seg);
                              setSegments(newSegments);
                            }}
                            className={`w-full bg-black/20 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none ${activeSegmentId === s.id ? 'text-white' : 'text-slate-300'}`}
                          />
                        </div>
                      </div>
                      {activeSegmentId === s.id && (
                        <div className="absolute top-0 right-0 w-1 h-full bg-white opacity-40"></div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="mt-auto text-center py-6 text-slate-600 text-xs">
          <p>© 2024 YouTube Turbo Looper • 本工具僅供學術與測試用途</p>
          <p className="mt-1">建議搭配 Chrome 瀏覽器以獲得最佳自動播放效果</p>
        </footer>
      </div>

      <style>{`
        .animate-spin-slow { animation: spin 4s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
      `}</style>
    </div>
  );
};

export default App;
