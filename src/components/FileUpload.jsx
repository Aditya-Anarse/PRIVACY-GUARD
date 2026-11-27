import { FileSpreadsheet, FileText, UploadCloud, X } from 'lucide-react';
import { useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';

export default function FileUpload({ fileName, fileType, onFileSelect, onClearFile }) {
  const txtInputRef = useRef(null);
  const csvInputRef = useRef(null);

  const onDrop = useCallback(
    (acceptedFiles) => {
      if (acceptedFiles && acceptedFiles.length > 0) {
        onFileSelect(acceptedFiles[0]);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    noClick: false,
    accept: {
      'text/plain': ['.txt'],
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.csv'],
    },
  });

  const handleSpecificInput = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Hidden dedicated TXT / CSV inputs */}
      <input
        ref={txtInputRef}
        type="file"
        accept=".txt,text/plain"
        className="hidden"
        onChange={handleSpecificInput}
      />
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleSpecificInput}
      />

      {/* Drag and drop zone */}
      <div
        {...getRootProps()}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-5 text-center transition-all ${
          isDragActive
            ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.25)]'
            : 'border-slate-700/80 bg-slate-950/40 hover:border-cyan-400/45 hover:bg-slate-900/60'
        }`}
      >
        <input {...getInputProps()} aria-label="Upload TXT or CSV file" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300 transition-transform group-hover:scale-105">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="mt-2.5 text-sm font-medium text-slate-200">
          {isDragActive
            ? 'Drop file to scan locally...'
            : 'Drag & drop a .TXT or .CSV file here, or click to browse'}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Processed in browser memory via File API • Max 5 MB • Zero upload
        </p>
      </div>

      {/* Explicit Upload TXT / CSV + Active File Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => txtInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <FileText className="h-3.5 w-3.5 text-cyan-400" />
            <span>Upload TXT File</span>
          </button>
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-400" />
            <span>Upload CSV File</span>
          </button>
        </div>

        {fileName && (
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200">
            <span className="font-mono uppercase text-[10px] text-cyan-400">{fileType || 'file'}</span>
            <span className="max-w-[180px] truncate font-medium">{fileName}</span>
            <button
              type="button"
              onClick={onClearFile}
              className="rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Clear loaded file"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
