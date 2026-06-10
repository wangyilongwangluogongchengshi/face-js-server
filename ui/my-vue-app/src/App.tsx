import { useEffect, useState, useRef } from 'react'
import './App.css'
import request from './request';

interface FaceData {
  face: string; 
  desc: string;
}

function App() {
  const [mode, setMode] = useState<string>('upload'); // 'upload' | 'compare' | 'localCompare'
  const [userId, setUserId] = useState<string>('');
  
  // File uploads
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [compareFile, setCompareFile] = useState<File | null>(null);
  const [image1, setImage1] = useState<File | null>(null);
  const [image2, setImage2] = useState<File | null>(null);

  // Previews (ObjectURLs)
  const [previewUpload, setPreviewUpload] = useState<string>('');
  const [previewCompare, setPreviewCompare] = useState<string>('');
  const [preview1, setPreview1] = useState<string>('');
  const [preview2, setPreview2] = useState<string>('');

  // Results & UI State
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [galleryFaces, setGalleryFaces] = useState<FaceData[]>([]);
  const [bestMatch, setBestMatch] = useState<{ user: string; similarity: number } | null>(null);
  const [localResult, setLocalResult] = useState<{ distance: number; similarity: number; isMatch: boolean } | null>(null);

  // Refs for file inputs
  const fileRefUpload = useRef<HTMLInputElement>(null);
  const fileRefCompare = useRef<HTMLInputElement>(null);
  const fileRef1 = useRef<HTMLInputElement>(null);
  const fileRef2 = useRef<HTMLInputElement>(null);

  // Clean up ObjectURLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (previewUpload) URL.revokeObjectURL(previewUpload);
      if (previewCompare) URL.revokeObjectURL(previewCompare);
      if (preview1) URL.revokeObjectURL(preview1);
      if (preview2) URL.revokeObjectURL(preview2);
    }
  }, [previewUpload, previewCompare, preview1, preview2]);

  // Fast fetch registered faces when userId is filled
  const fetchUserFaces = async (idToFetch: string) => {
    if (!idToFetch.trim()) {
      setGalleryFaces([]);
      return;
    }
    try {
      const res = await request(`/v2/faces/${idToFetch}`, 'get', {});
      if (res && res.faces) {

        setGalleryFaces(res.faces);
      } else {
        setGalleryFaces([]);
      }
    } catch (err) {
      console.error('Error fetching user faces', err);
    }
  };

  const clearMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  // Triggered when Mode is changed
  const handleModeChange = (newMode: string) => {
    setMode(newMode);
    clearMessages();
    setBestMatch(null);
    setLocalResult(null);
  };

  // 1. Upload face handler
  const handleUploadFace = async () => {
    if (!userId.trim()) {
      setErrorMsg('请输入用户 ID');
      return;
    }
    if (!uploadFile) {
      setErrorMsg('请选择一张包含人脸的图片');
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await request(`/v2/face/${userId.trim()}`, 'post', formData);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.success) {
        setSuccessMsg(`成功上传并注册用户 ${userId} 的人脸！`);
        setGalleryFaces(res.faces || []);
        // Reset file select
        setUploadFile(null);
        setPreviewUpload('');
      }
    } catch (err: any) {
      setErrorMsg(err.message || '上传注册失败');
    } finally {
      setLoading(false);
    }
  };

  // 2. System compare (Search by face) handler
  const handleSystemCompare = async () => {
    if (!compareFile) {
      setErrorMsg('请选择一张需要对比的人脸图片');
      return;
    }

    setLoading(true);
    clearMessages();
    setBestMatch(null);

    try {
      const formData = new FormData();
      formData.append('file', compareFile);

      const res = await request('/v2/userByFace', 'post', formData);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.bestMatch) {
        setBestMatch(res.bestMatch);
        setSuccessMsg(`人脸对比检索成功！`);
        // Retrieve matched user's registered gallery to verify!
        const matchUser = res.bestMatch.user;
        const facesRes = await request(`/v2/faces/${matchUser}`, 'get', {});
        if (facesRes && facesRes.faces) {
          setGalleryFaces(facesRes.faces);
        }
      } else {
        setBestMatch(null);
        setErrorMsg('未在系统库中搜索到匹配的人脸');
      }
    } catch (err: any) {
      setErrorMsg(err.message || '系统比对失败');
    } finally {
      setLoading(false);
    }
  };

  // 3. Local compare (Face VS Face) handler
  const handleLocalCompare = async () => {
    if (!image1 || !image2) {
      setErrorMsg('请同时上传两张图片以进行对比');
      return;
    }

    setLoading(true);
    clearMessages();
    setLocalResult(null);

    try {
      const formData = new FormData();
      formData.append('file1', image1);
      formData.append('file2', image2);

      const res = await request('/v2/userVsUser', 'post', formData);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setLocalResult(res);
        setSuccessMsg('本地两张图片对比计算完成！');
      }
    } catch (err: any) {
      setErrorMsg(err.message || '本地对比比对错误');
    } finally {
      setLoading(false);
    }
  };

  // 4. Delete user all faces
  const handleDeleteUserFaces = async () => {
    if (!userId.trim()) return;
    if (!confirm(`确定要清空用户 ${userId} 的所有人脸库吗？此操作不可逆！`)) return;

    setLoading(true);
    clearMessages();

    try {
      const res = await request(`/v2/face/${userId.trim()}`, 'delete', {});
      if (res.success) {
        setSuccessMsg(`成功清空用户 ${userId} 的所有人脸数据。`);
        setGalleryFaces([]);
      } else {
        setErrorMsg(res.error || '清空失败');
      }
    } catch (err: any) {
      setErrorMsg(err.message || '清空操作异常');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* App Header */}
      <header className="header">
        <div className="header-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 10h-.01M6 10h-.01M9 14h6" />
            <rect x="3" y="3" width="18" height="18" rx="2" />
          </svg>
        </div>
        <h1 className="app-title">Genee Face ID</h1>
        <p className="app-subtitle">高精度 WebAssembly 离线人脸检测与识别系统</p>
      </header>

      {/* Mode Switches */}
      <div className="tabs-container">
        <button
          className={`tab-btn ${mode === 'upload' ? 'active' : ''}`}
          onClick={() => handleModeChange('upload')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          录入人脸
        </button>
        <button
          className={`tab-btn ${mode === 'compare' ? 'active' : ''}`}
          onClick={() => handleModeChange('compare')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="12" cy="10" r="3" />
            <path d="M7 21v-2a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2" />
          </svg>
          底库检索
        </button>
        <button
          className={`tab-btn ${mode === 'localCompare' ? 'active' : ''}`}
          onClick={() => handleModeChange('localCompare')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="18" cy="18" r="3" />
            <circle cx="6" cy="6" r="3" />
            <path d="M13 6h3a2 2 0 0 1 2 2v5" />
            <path d="M11 18H8a2 2 0 0 1-2-2v-5" />
          </svg>
          双图对比
        </button>
      </div>

      {/* Messages */}
      {errorMsg && (
        <div className="card" style={{ borderLeft: '4px solid #ef4444', padding: '16px 24px', marginBottom: '24px', background: 'rgba(239,68,68,0.05)' }}>
          <p style={{ color: '#ef4444', fontWeight: 500, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>⚠️</span> {errorMsg}
          </p>
        </div>
      )}
      {successMsg && (
        <div className="card" style={{ borderLeft: '4px solid #10b981', padding: '16px 24px', marginBottom: '24px', background: 'rgba(16,185,129,0.05)' }}>
          <p style={{ color: '#10b981', fontWeight: 500, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>✅</span> {successMsg}
          </p>
        </div>
      )}

      {/* Primary Card */}
      <div className="card">
        {mode === 'upload' && (
          <div className="form-container">
            <div className="form-group">
              <label className="form-label">用户 ID</label>
              <input
                type="text"
                className="text-input"
                placeholder="请输入数字/英文用户 ID，如 user_01"
                value={userId}
                onChange={(e) => {
                  const val = e.target.value;
                  setUserId(val);
                  fetchUserFaces(val);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">人脸照片</label>
              
              {previewUpload ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="preview-container">
                    <img src={previewUpload} alt="Preview" className="preview-img" />
                    <button
                      className="btn-remove-preview"
                      onClick={() => {
                        setUploadFile(null);
                        setPreviewUpload('');
                      }}
                      title="移除图片"
                    >
                      ×
                    </button>
                  </div>
                  <button
                    className="btn-primary"
                    disabled={loading}
                    onClick={handleUploadFace}
                  >
                    {loading ? <div className="spinner"></div> : '录入此人脸'}
                  </button>
                </div>
              ) : (
                <div
                  className="upload-zone"
                  onClick={() => fileRefUpload.current?.click()}
                >
                  <svg className="upload-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <p className="upload-text">点击上传人脸照片</p>
                  <p className="upload-hint">支持 JPG、PNG、WebP，最大 10MB，自动裁剪核心人脸区域</p>
                  <input
                    type="file"
                    ref={fileRefUpload}
                    className="file-input"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setUploadFile(file);
                        setPreviewUpload(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'compare' && (
          <div className="form-container">
            <div className="form-group">
              <label className="form-label">待对比人脸</label>
              
              {previewCompare ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="preview-container">
                    <img src={previewCompare} alt="Compare Preview" className="preview-img" />
                    <button
                      className="btn-remove-preview"
                      onClick={() => {
                        setCompareFile(null);
                        setPreviewCompare('');
                        setBestMatch(null);
                        setGalleryFaces([]);
                      }}
                      title="移除图片"
                    >
                      ×
                    </button>
                  </div>
                  <button
                    className="btn-primary"
                    disabled={loading}
                    onClick={handleSystemCompare}
                  >
                    {loading ? <div className="spinner"></div> : '搜索匹配用户'}
                  </button>
                </div>
              ) : (
                <div
                  className="upload-zone"
                  onClick={() => fileRefCompare.current?.click()}
                >
                  <svg className="upload-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <p className="upload-text">选取图片检索底库</p>
                  <p className="upload-hint">上传需检测图片，系统将在已注册数据库中搜寻最相似用户</p>
                  <input
                    type="file"
                    ref={fileRefCompare}
                    className="file-input"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setCompareFile(file);
                        setPreviewCompare(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {bestMatch && (
              <div className="result-section">
                <h3 className="result-title">
                  <span>📊</span> 检索比对结果
                </h3>
                <div className="comparison-card">
                  <div className={`comparison-badge badge-success`}>
                    匹配成功
                  </div>
                  <div className="meter-container">
                    <div className="meter-header">
                      <span>相似度</span>
                      <span style={{ fontWeight: 'bold', color: '#10b981' }}>{bestMatch.similarity.toFixed(2)}%</span>
                    </div>
                    <div className="meter-bar">
                      <div
                        className="meter-fill bg-success"
                        style={{ width: `${bestMatch.similarity}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="metrics-list">
                    <div className="metric-item">
                      <span className="metric-label">推荐匹配 ID</span>
                      <span className="metric-value">{bestMatch.user}</span>
                    </div>
                    <div className="metric-item">
                      <span className="metric-label">判断结论</span>
                      <span className="metric-value">高概率为同一人</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'localCompare' && (
          <div className="form-container">
            <div className="compare-grid">
              {/* Image 1 */}
              <div className="compare-col">
                <label className="form-label">人脸图 A</label>
                {preview1 ? (
                  <div className="preview-container">
                    <img src={preview1} alt="Preview 1" className="preview-img" />
                    <button
                      className="btn-remove-preview"
                      onClick={() => {
                        setImage1(null);
                        setPreview1('');
                      }}
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="upload-zone" onClick={() => fileRef1.current?.click()}>
                    <svg className="upload-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    <p style={{ fontSize: '13px', fontWeight: 600, margin: 0 }}>主照片</p>
                    <input
                      type="file"
                      ref={fileRef1}
                      className="file-input"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setImage1(file);
                          setPreview1(URL.createObjectURL(file));
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Image 2 */}
              <div className="compare-col">
                <label className="form-label">人脸图 B</label>
                {preview2 ? (
                  <div className="preview-container">
                    <img src={preview2} alt="Preview 2" className="preview-img" />
                    <button
                      className="btn-remove-preview"
                      onClick={() => {
                        setImage2(null);
                        setPreview2('');
                      }}
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="upload-zone" onClick={() => fileRef2.current?.click()}>
                    <svg className="upload-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    <p style={{ fontSize: '13px', fontWeight: 600, margin: 0 }}>对比照片</p>
                    <input
                      type="file"
                      ref={fileRef2}
                      className="file-input"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setImage2(file);
                          setPreview2(URL.createObjectURL(file));
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            <button
              className="btn-primary"
              disabled={loading || !image1 || !image2}
              onClick={handleLocalCompare}
            >
              {loading ? <div className="spinner"></div> : '对比两张人脸'}
            </button>

            {localResult && (
              <div className="result-section">
                <h3 className="result-title">
                  <span>📊</span> 对比分析数值
                </h3>
                <div className="comparison-card">
                  <div className={`comparison-badge ${localResult.isMatch ? 'badge-success' : 'badge-fail'}`}>
                    {localResult.isMatch ? '判定匹配' : '未匹配'}
                  </div>
                  <div className="meter-container">
                    <div className="meter-header">
                      <span>相似度</span>
                      <span style={{ fontWeight: 'bold', color: localResult.isMatch ? '#10b981' : '#ef4444' }}>
                        {localResult.similarity.toFixed(2)}%
                      </span>
                    </div>
                    <div className="meter-bar">
                      <div
                        className={`meter-fill ${localResult.isMatch ? 'bg-success' : 'bg-fail'}`}
                        style={{ width: `${localResult.similarity}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="metrics-list">
                    <div className="metric-item">
                      <span className="metric-label">欧氏距离(Distance)</span>
                      <span className="metric-value">{localResult.distance.toFixed(4)}</span>
                    </div>
                    <div className="metric-item">
                      <span className="metric-label">判定阈值</span>
                      <span className="metric-value">&lt; 0.60 (距离越小越像)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {galleryFaces.length > 0 && (
        <div className="card gallery-section">
          <div className="gallery-title">
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: 'var(--text-h)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🖼️</span> 
              {mode === 'compare' && bestMatch ? `匹配用户 [${bestMatch.user}] 的人脸库` : `用户 [${userId}] 的注册人脸库`} ({galleryFaces.length} 张)
            </h3>
            {mode === 'upload' && userId && (
              <button
                className="btn-danger-outline"
                disabled={loading}
                onClick={handleDeleteUserFaces}
              >
                清空图库
              </button>
            )}
          </div>
          <div className="gallery-grid">
            {galleryFaces.map((face, index) => (
              <div className="gallery-item" key={index}>
               
                <img src={face.face} alt={`face-${index}`} className="gallery-img" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
