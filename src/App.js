import React, { useState, useEffect } from 'react';
import './App.css'; 

function App() {
  // เปลี่ยนโครงสร้าง State: เก็บทั้ง File Object และ Preview URL คู่กัน
  const [fileDataList, setFileDataList] = useState([]); 
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const API_ENDPOINT = "https://zgmkfxzrdbmnu5mdx4mmtr4pau0wvmxx.lambda-url.us-east-1.on.aws/";

  // ✅ Cleanup Hook: ล้าง Memory เมื่อ Component ถูกทำลาย หรือมีการเปลี่ยนไฟล์ใหม่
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
      
      // สร้างโครงสร้างข้อมูลใหม่ เก็บไฟล์คู่กับ Preview URL
      const newFileData = filesArray.map(file => ({
        fileObj: file,
        // สร้าง URL เฉพาะถ้าเป็นรูปภาพ (PDF จะเป็น null)
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        isPdf: file.type.includes('pdf')
      }));

      setFileDataList(newFileData);
      setResults([]);
      setError(null);
    }
  };

  // ฟังก์ชันย่อย: รับ fileData (ที่มีทั้งไฟล์และ URL)
  const processSingleFile = async (fileData) => {
    const file = fileData.fileObj;
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file
      });

      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      return { 
        fileName: file.name, 
        previewUrl: fileData.previewUrl, // ✅ ส่ง Preview URL กลับไปด้วย
        isPdf: fileData.isPdf,
        status: 'success', 
        documents: data.documents || [] 
      };

    } catch (err) {
      return { 
        fileName: file.name, 
        previewUrl: fileData.previewUrl, // ✅ ส่ง Preview URL กลับไปด้วยแม้จะ Error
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
      // ยิง API พร้อมกันตามรายการใน fileDataList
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
        <h1 className="header">AI Tax ID Extractor (Multi-File & Preview)</h1>
        <p className="sub-header">Hybrid OCR System</p>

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

              {/* ✅ ส่วนแสดงผลลัพธ์แบบ Flex: ซ้ายรูป - ขวาข้อมูล */}
              <div className="result-body-flex">
                
                {/* --- คอลัมน์ซ้าย: รูป Preview --- */}
                <div className="preview-column">
                  {res.previewUrl ? (
                    <img src={res.previewUrl} alt={res.fileName} className="result-preview-image" />
                  ) : (
                    // ถ้าเป็น PDF หรือไม่มีรูป ให้แสดง Placeholder
                    <div className="pdf-placeholder">
                      {res.isPdf ? "📄 PDF Document" : "No Preview"}
                    </div>
                  )}
                </div>

                {/* --- คอลัมน์ขวา: ข้อมูลที่ดึงได้ --- */}
                <div className="data-column">
                  {res.status === 'error' && (
                    <div className="file-error">Error: {res.error}</div>
                  )}


                  {res.status === 'success' && res.documents.map((doc, docIndex) => (
                    <div key={docIndex} className="page-result">
                      {/* <div className="page-info">📄 หน้าที่ {doc.page}</div> */}
                      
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
              </div> {/* End result-body-flex */}

            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

export default App;