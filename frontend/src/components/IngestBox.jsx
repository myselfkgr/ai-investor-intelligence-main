import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileUp, File, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ingestDocument } from '../services/api';

const IngestBox = ({ onIngestSuccess }) => {
  const [company, setCompany] = useState('');
  const [year, setYear] = useState('');
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf') {
        setFile(droppedFile);
      } else {
        toast.error('Please upload a PDF file.');
      }
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
      } else {
        toast.error('Please upload a PDF file.');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!company.trim()) {
      return toast.error('Company name is required.');
    }
    if (!/^\d{4}$/.test(year)) {
      return toast.error('Year must be 4 digits.');
    }
    if (!file) {
      return toast.error('Please select a PDF file.');
    }

    setIsUploading(true);
    setProgress(0);

    try {
      await ingestDocument(company.trim(), Number(year), file, (progressEvent) => {
        if (progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        }
      });

      toast.success('Report uploaded successfully!');
      setCompany('');
      setYear('');
      setFile(null);
      if (onIngestSuccess) {
        onIngestSuccess();
      }
    } catch (error) {
      console.error('Ingestion error:', error);
      toast.error('Failed to upload report.');
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5"
    >
      <div className="flex items-center gap-2 mb-5">
        <Upload className="w-5 h-5 text-white" />
        <h2 className="text-white text-sm font-semibold uppercase tracking-wider">Upload Report</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Company</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Apple"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 outline-none transition-all text-sm"
              disabled={isUploading}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="YYYY"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 outline-none transition-all text-sm"
              disabled={isUploading}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Document (PDF)</label>
          {!file ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                isDragging ? 'border-cyan-400/50 bg-cyan-400/5' : 'border-white/20 hover:border-white/40 bg-white/5'
              }`}
            >
              <FileUp className={`w-8 h-8 ${isDragging ? 'text-cyan-400' : 'text-slate-400'}`} />
              <p className="text-sm text-slate-300">Drag & drop PDF here</p>
              <p className="text-xs text-slate-500">or click to browse</p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="application/pdf"
                className="hidden"
                disabled={isUploading}
              />
            </div>
          ) : (
            <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3 overflow-hidden">
                <File className="w-5 h-5 text-cyan-400 shrink-0" />
                <span className="text-sm text-white truncate">{file.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setFile(null)}
                disabled={isUploading}
                className="p-1 hover:bg-white/10 rounded-full transition-colors shrink-0"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          )}
        </div>

        {isUploading && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>Uploading...</span>
              <span>{progress}%</span>
            </div>
            <div className="bg-white/10 rounded-full h-1.5 overflow-hidden">
              <motion.div 
                className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isUploading || !company || !year || !file}
          className="w-full py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Process Report'
          )}
        </button>
      </form>
    </motion.div>
  );
};

export default IngestBox;
