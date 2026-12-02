import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, RotateCw, ScanLine, Upload } from 'lucide-react';
import { groupsApi, receiptsApi } from '@/api/endpoints';
import { useToast } from '@/contexts/ToastContext';
import type { ExpenseCategory, Receipt } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { EXPENSE_CATEGORIES } from '@/components/ui/CategoryIcon';
import { ExpenseModal } from '@/components/expenses/ExpenseModal';

export function ReceiptScannerPage() {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const [merchant, setMerchant] = useState('');
  const [receiptDate, setReceiptDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [totalAmount, setTotalAmount] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Other');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const scanMutation = useMutation({
    mutationFn: async (selectedFile: File) => {
      const uploaded = await receiptsApi.upload(selectedFile);
      const processed = await receiptsApi.process(uploaded.id);
      return processed;
    },
    onSuccess: (res) => {
      setReceipt(res);
      const ext = res.extracted_data;
      if (ext) {
        setMerchant(ext.merchant || '');
        setReceiptDate(ext.receipt_date || new Date().toISOString().slice(0, 10));
        setTotalAmount(ext.total_amount ? String(ext.total_amount) : '');
        setTaxAmount(ext.tax_amount ? String(ext.tax_amount) : '');
        setCategory(ext.suggested_category || 'Other');
      }
      toast({
        title: res.ocr_status === 'processed' ? 'Receipt scanned' : 'Receipt uploaded (manual review)',
        description: res.extracted_data?.confidence_note,
        variant: res.ocr_status === 'processed' ? 'success' : 'info',
      });
    },
    onError: (err: Error) => {
      toast({ title: 'Scan failed', description: err.message, variant: 'error' });
    },
  });

  const selectFile = (f: File) => {
    setFile(f);
    setRotation(0);
    setReceipt(null);
    if (f.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(f));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) selectFile(f);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) selectFile(f);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Receipt Scanner & OCR</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload a receipt image or PDF, extract fields via OCR, review for accuracy, and save as an expense.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload & Preview */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>1. Upload Receipt</CardTitle>
            {previewUrl && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRotation((r) => (r + 90) % 360)}
              >
                <RotateCw className="h-3.5 w-3.5" /> Rotate
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-brand-500 bg-brand-600/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-brand-400 dark:border-navy-border dark:bg-navy-elevated/60'
              }`}
            >
              <Upload className="h-8 w-8 text-brand-600 dark:text-brand-400" />
              <p className="mt-2 text-sm font-semibold text-[#080D1B] dark:text-navy-softwhite">
                {file ? file.name : 'Drag & drop or click to upload receipt'}
              </p>
              <p className="mt-1 text-xs text-slate-500">JPEG, PNG, WEBP, or PDF up to 10 MB</p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2 dark:border-slate-800 dark:bg-slate-950">
                <img
                  src={previewUrl}
                  alt="Receipt preview"
                  style={{ transform: `rotate(${rotation}deg)` }}
                  className="mx-auto max-h-72 rounded-lg object-contain transition-transform"
                />
              </div>
            )}

            <Button
              className="w-full"
              disabled={!file}
              isLoading={scanMutation.isPending}
              onClick={() => file && scanMutation.mutate(file)}
            >
              <ScanLine className="h-4 w-4" /> Process Receipt with OCR
            </Button>
          </CardContent>
        </Card>

        {/* Review & Confirm */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>2. Review Extracted Details</CardTitle>
            {receipt && (
              <Badge variant={receipt.ocr_status === 'processed' ? 'emerald' : 'amber'}>
                {receipt.ocr_status}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {receipt?.extracted_data?.confidence_note && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{receipt.extracted_data.confidence_note}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Merchant / Title"
                placeholder="e.g. Blue Tokai Coffee"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
              />
              <Input
                label="Date"
                type="date"
                value={receiptDate}
                onChange={(e) => setReceiptDate(e.target.value)}
              />
              <Input
                label="Total Amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
              />
              <Input
                label="Tax Amount (optional)"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Suggested Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {receipt?.raw_ocr_text && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Raw OCR Output
                </label>
                <pre className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  {receipt.raw_ocr_text}
                </pre>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="emerald"
                disabled={!merchant.trim() || !totalAmount || parseFloat(totalAmount) <= 0}
                onClick={() => setExpenseModalOpen(true)}
              >
                <CheckCircle2 className="h-4 w-4" /> Continue to Create Expense
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        groups={groups}
        initialPrefill={{
          title: merchant,
          amount: parseFloat(totalAmount) || 0,
          expense_date: receiptDate,
          category,
          receipt_id: receipt?.id,
        }}
      />
    </div>
  );
}
