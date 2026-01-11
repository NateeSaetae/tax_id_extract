import React, { useState } from 'react';
import './App.css'; // อย่าลืมบรรทัดนี้เพื่อดึง CSS เข้ามาใช้

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ⚠️ ใส่ API Key ของคุณที่นี่
  const API_ENDPOINT = "https://zgmkfxzrdbmnu5mdx4mmtr4pau0wvmxx.lambda-url.us-east-1.on.aws/";
  const API_KEY = "PDEjzlwE0p587PHUGTZXw6a39tncg6i96sCKYKWG"; 

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setResult(null);
      setError(null);

      if (file.type.startsWith('image/')) {
        const objectUrl = URL.createObjectURL(file);
        setImagePreview(objectUrl);
      } else {
        setImagePreview(null);
      }
    }
  };

  const handleExtractTaxID = async () => {
    if (!selectedFile) {
      setError("กรุณาเลือกไฟล์รูปภาพก่อนครับ");
      return;
    }

    if (!API_KEY) {
      setError("อย่าลืมใส่ API KEY ในโค้ดก่อนนะครับ!");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          //'x-api-key': API_KEY,
          'Content-Type': selectedFile.type
        },
        body: selectedFile
      });

      if (!response.ok) {
        throw new Error(`Server Error: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);

    } catch (err) {
      console.error("Error extracting data:", err);
      setError("เกิดข้อผิดพลาด: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="card">
        <h1 className="header">📸 AI Tax ID Extractor</h1>
        <p className="sub-header">Hybrid OCR (Textract + Claude 3.5 Sonnet)</p>

        {/* Upload Section */}
        <div className="upload-section">
          <input 
            type="file" 
            accept="image/*, application/pdf"
            onChange={handleFileChange}
            className="file-input"
          />
        </div>

        {/* Preview Section */}
        {imagePreview && (
          <div className="preview-container">
            <img src={imagePreview} alt="Preview" className="preview-image" />
          </div>
        )}

        {/* Action Button */}
        <button 
          onClick={handleExtractTaxID} 
          disabled={loading || !selectedFile}
          className="btn-primary"
        >
          {loading ? "กำลังประมวลผล..." : "ดึงข้อมูล Tax ID"}
        </button>

        {/* Error Message */}
        {error && (
          <div className="error-box">
            ⚠️ {error}
          </div>
        )}

        {/* Result Section */}
        {result && (
          <div className="result-box">
            <h3 className="result-title">✅ ผลลัพธ์ที่ได้:</h3>
            
            <div className="result-item">
              <span className="label">Tax ID:</span>
              <span className="value-highlight">{result.tax_id || "Not Found"}</span>
            </div>
            
            <div className="result-item">
              <span className="label">Confidence:</span>
              <span>{result.confidence}</span>
            </div>
            
            <div className="result-item">
              <span className="label">Processed By:</span>
              <span className={`badge ${result.processed_by?.includes('Bedrock') ? 'bedrock' : 'textract'}`}>
                {result.processed_by}
              </span>
            </div>

            {/* Raw JSON Toggle */}
            <details>
              <summary>ดู JSON เต็ม</summary>
              <pre className="code-block">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;