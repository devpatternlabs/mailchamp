'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Upload,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Check,
} from 'lucide-react';

export default function ImportCSVPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;
    setFile(uploadedFile);

    const text = await uploadedFile.text();
    const rows = parseCSVText(text);

    if (rows.length < 2) {
      alert('The CSV file appears to be empty or missing header rows.');
      return;
    }

    const headers = rows[0].map((h: string) => h.toLowerCase().trim());
    const emailIdx = headers.indexOf('email');
    const nameIdx = headers.findIndex((h: string) => h === 'name' || h === 'full_name' || h === 'first_name');
    const tagIdx = headers.findIndex((h: string) => h === 'tag' || h === 'tags');

    if (emailIdx === -1) {
      alert('CSV must contain an "email" column header.');
      return;
    }

    const dataRows = rows.slice(1).map((r: string[]) => ({
      email: (r[emailIdx] || '').trim(),
      name: nameIdx !== -1 ? (r[nameIdx] || '').trim() : '',
      tag: tagIdx !== -1 ? (r[tagIdx] || 'Imported').trim() : 'Imported',
    })).filter((r: any) => /^\S+@\S+\.\S+$/.test(r.email));

    setParsedRows(dataRows);
  };

  const handleStartImport = async () => {
    if (!consentConfirmed) {
      alert('You must confirm that all imported contacts granted verifiable marketing permission.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/contacts/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent_confirmed: true,
          source: file ? file.name : 'CSV Upload',
          rows: parsedRows,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResult(data);
      } else {
        alert('Import Error: ' + data.error);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const parseCSVText = (text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    return lines.map((l) => l.split(',').map((cell) => cell.replace(/^"|"$/g, '').trim()));
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/audience"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Audience</span>
        </Link>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Audience Ingestion</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Import Contacts via CSV</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Upload permission-based lists. Bluewave validates formatting, dedupes automatically, and creates consent audit trails.
        </p>
      </div>

      {result ? (
        <div className="bg-white p-8 rounded-2xl border border-stroke shadow-card text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-navy">Import Completed Successfully!</h2>
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto py-2">
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-xs text-mutedText block">Processed</span>
              <strong className="text-base text-navy">{result.totalProcessed}</strong>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <span className="text-xs text-emerald-700 block">Imported</span>
              <strong className="text-base text-emerald-700">{result.importedCount}</strong>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl">
              <span className="text-xs text-amber-700 block">Duplicates</span>
              <strong className="text-base text-amber-700">{result.skippedDuplicates}</strong>
            </div>
          </div>
          <div className="pt-4 flex justify-center gap-3">
            <Link
              href="/audience"
              className="px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
            >
              View Updated Contacts &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
          {/* Upload Dropzone */}
          <div className="border-2 border-dashed border-stroke hover:border-bluewave-500 rounded-2xl p-8 text-center transition-colors bg-[#fbfdff]">
            <Upload className="w-8 h-8 text-bluewave-600 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-navy">Upload CSV spreadsheet</h3>
            <p className="text-xs text-mutedText mt-1 mb-4">
              Columns should include headers: <code className="bg-ice/50 px-1.5 py-0.5 rounded font-mono">email</code>, <code className="bg-ice/50 px-1.5 py-0.5 rounded font-mono">name</code>, <code className="bg-ice/50 px-1.5 py-0.5 rounded font-mono">tag</code>
            </p>
            <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md shadow-bluewave-600/20">
              <FileText className="w-4 h-4" />
              <span>{file ? file.name : 'Select CSV File'}</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {/* Parsed Rows Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-navy uppercase tracking-wider">
                  Preview ({parsedRows.length} valid rows found)
                </h4>
                <span className="text-xs text-mutedText">Showing first 5 entries</span>
              </div>

              <div className="overflow-x-auto border border-stroke rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8faff] border-b border-stroke text-[11px] font-bold text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-4">Email</th>
                      <th className="py-2.5 px-4">Name</th>
                      <th className="py-2.5 px-4">Tag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stroke">
                    {parsedRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-4 font-medium text-navy">{r.email}</td>
                        <td className="py-2.5 px-4 text-slate-600">{r.name || '—'}</td>
                        <td className="py-2.5 px-4 text-slate-600">{r.tag}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mandatory Consent Checkbox */}
              <div className="p-4 rounded-xl bg-ice/40 border border-bluewave-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentConfirmed}
                    onChange={(e) => setConsentConfirmed(e.target.checked)}
                    className="mt-1 rounded text-bluewave-600 focus:ring-bluewave-500"
                  />
                  <span className="text-xs text-bluewave-900 leading-relaxed">
                    <strong>Mandatory Opt-in Permission Confirmation:</strong> I attest that all individuals in this list have explicitly opted in and consented to receive marketing broadcasts from this organization. Scraped, purchased, or third-party rented lists are strictly prohibited and will cause immediate domain reputation loss.
                  </span>
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleStartImport}
                  disabled={loading || !consentConfirmed}
                  className="px-6 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
                >
                  {loading ? 'Importing contacts...' : `Start Import (${parsedRows.length} contacts)`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
