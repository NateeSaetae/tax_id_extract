import React, { useState, useEffect } from 'react';
import './App.css'; 

function App() {
  const [fileDataList, setFileDataList] = useState([]); 
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const API_ENDPOINT = "https://evdxlaygml.execute-api.us-east-1.amazonaws.com/prod/extract";
  const API_KEY = "PDEjzlwE0p587PHUGTZXw6a39tncg6i96sCKYKWG"; 

  // Cleanup Hook
  useEffect(() => {
    return () => {
      fileDataList.forEach(item => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [fileDataList]);

  const handleFileChange = (e) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const newFileData = filesArray.map(file => ({
        fileObj: file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        isPdf: file.type.includes('pdf')
      }));

      setFileDataList(newFileData);
      setResults([]);
      setError(null);
    }
  };

  const processSingleFile = async (fileData) => {
    const file = fileData.fileObj;
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': file.type,
          'x-api-key': API_KEY
        },
        body: file
      });

      if (response.status === 403) {
        throw new Error("Access Denied: API Key ไม่ถูกต้อง หรือโควต้าหมด");
      }

      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      return { 
        fileName: file.name, 
        previewUrl: fileData.previewUrl,
        isPdf: fileData.isPdf,
        status: 'success', 
        documents: data.documents || [] 
      };

    } catch (err) {
      return { 
        fileName: file.name, 
        previewUrl: fileData.previewUrl,
        isPdf: fileData.isPdf,
        status: 'error', 
        error: err.message,
        documents: []
      };
    }
  };

  const handleExtractTaxID = async () => {
    if (fileDataList.length === 0) {
      setError("กรุณาเลือกไฟล์อย่างน้อย 1 ไฟล์ครับ");
      return;
    }

    setLoading(true);
    setResults([]);
    setError(null);

    try {
      const uploadPromises = fileDataList.map(fileData => processSingleFile(fileData));
      const allResults = await Promise.all(uploadPromises);
      setResults(allResults);

    } catch (err) {
      console.error("Critical Error:", err);
      setError("ระบบขัดข้อง: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="card main-card">
        <h1 className="header">AI Tax ID Extractor (Commercial API)</h1>
        <p className="sub-header">Hybrid OCR System via AWS API Gateway</p>

        {/* Upload Section */}
        <div className="upload-section">
          <input 
            type="file" 
            multiple
            accept="image/*, application/pdf"
            onChange={handleFileChange}
            className="file-input"
          />
          <div className="file-count">
            {fileDataList.length > 0 
              ? `เลือกแล้ว ${fileDataList.length} ไฟล์` 
              : "ยังไม่ได้เลือกไฟล์"}
          </div>
        </div>

        {/* Action Button */}
        <button 
          onClick={handleExtractTaxID} 
          disabled={loading || fileDataList.length === 0}
          className="btn-primary"
        >
          {loading ? `กำลังประมวลผล ${fileDataList.length} ไฟล์...` : "เริ่มดึงข้อมูล (Extract)"}
        </button>

        {error && <div className="error-box">⚠️ {error}</div>}

        {/* Results Section */}
        <div className="results-wrapper">
          {results.map((res, index) => (
            <div key={index} className={`file-result-card ${res.status}`}>
              
              <div className="file-header">
                <h3>📁 {res.fileName}</h3>
                <span className={`status-badge ${res.status}`}>
                  {res.status === 'success' ? '✅ สำเร็จ' : '❌ ล้มเหลว'}
                </span>
              </div>

              <div className="result-body-flex">
                
                {/* Preview Column */}
                <div className="preview-column">
                  {res.previewUrl ? (
                    <img src={res.previewUrl} alt={res.fileName} className="result-preview-image" />
                  ) : (
                    <div className="pdf-placeholder">
                      {res.isPdf ? "📄 PDF Document" : "No Preview"}
                    </div>
                  )}
                </div>

                {/* Data Column */}
                <div className="data-column">
                  {res.status === 'error' && (
                    <div className="file-error">Error: {res.error}</div>
                  )}

                  {res.status === 'success' && res.documents.map((doc, docIndex) => (
                    <div key={docIndex} className="page-result">
                      
                      <div className="data-row">
                        <span className="label">Tax ID:</span>
                        <span className="value tax-id">{doc.tax_id || "Not Found"}</span>
                      </div>
                      
                      {doc.processed_by?.includes('Bedrock') 
                      ? <></> 
                      :
                        <div className="data-row">
                          <span className="label">Confidence:</span>
                          <span className="value">{doc.confidence}</span> 
                        </div>
                      }

                      <div className="data-row smaller-text">
                        <span className="label">By:</span>
                        <span className={`badge ${doc.processed_by?.includes('Bedrock') ? 'bedrock' : 'textract'}`}>
                          {doc.processed_by}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div> 

            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

export default App;