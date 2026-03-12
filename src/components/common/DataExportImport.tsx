'use client';

import { Button } from '@/components/ui/button';
import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { convertToCSV, downloadCSV, parseCSV } from '@/lib/csv';

interface DataExportProps<T> {
    data: T[];
    filename?: string;
    variant?: 'default' | 'outline' | 'ghost' | 'secondary';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    className?: string;
    label?: string;
}

export function DataExportButton<T extends Record<string, any>>({
    data,
    filename = 'export.csv',
    variant = 'outline',
    size = 'sm',
    className,
    label = 'Export'
}: DataExportProps<T>) {

    const handleExport = () => {
        try {
            if (!data || data.length === 0) {
                toast.error("No data to export");
                return;
            }
            const csv = convertToCSV(data);
            downloadCSV(csv, filename);
            toast.success("Export successful");
        } catch (error) {
            console.error(error);
            toast.error("Export failed");
        }
    };

    return (
        <Button variant={variant} size={size} className={className} onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            {label}
        </Button>
    );
}

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from '@/components/ui/dialog';
import { FileText } from 'lucide-react';

interface DataImportProps {
    onImport: (data: any[]) => Promise<void>;
    variant?: 'default' | 'outline' | 'ghost' | 'secondary';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    className?: string;
    label?: string;
    sampleData?: Record<string, any>[]; // Optional sample data for template
}

export function DataImportButton({
    onImport,
    variant = 'outline',
    size = 'sm',
    className,
    label = 'Import',
    sampleData
}: DataImportProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [importing, setImporting] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImporting(true);
        const reader = new FileReader();

        reader.onload = async (event) => {
            try {
                const text = event.target?.result as string;
                if (!text) throw new Error("Empty file");

                const data = parseCSV(text);
                if (data.length === 0) {
                    toast.warning("No valid records found in CSV");
                    return;
                }

                await onImport(data);
                toast.success(`Successfully imported ${data.length} records`);
                setIsDialogOpen(false); // Close dialog on success
            } catch (error) {
                console.error(error);
                toast.error("Import failed check console for details");
            } finally {
                setImporting(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
            }
        };

        reader.onerror = () => {
            toast.error("Error reading file");
            setImporting(false);
        };

        reader.readAsText(file);
    };

    const handleDownloadTemplate = () => {
        if (!sampleData || sampleData.length === 0) return;
        const csv = convertToCSV(sampleData);
        downloadCSV(csv, 'import_template.csv');
        toast.success("Template downloaded");
    };

    const triggerFileSelect = () => {
        fileInputRef.current?.click();
    };

    // If no sample data, behave like before (direct file select)
    if (!sampleData) {
        return (
            <>
                <input
                    type="file"
                    accept=".csv"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                />
                <Button
                    variant={variant}
                    size={size}
                    className={className}
                    onClick={triggerFileSelect}
                    disabled={importing}
                >
                    <Upload className="mr-2 h-4 w-4" />
                    {importing ? 'Importing...' : label}
                </Button>
            </>
        );
    }

    return (
        <>
            <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
            />

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <Button
                    variant={variant}
                    size={size}
                    className={className}
                    onClick={() => setIsDialogOpen(true)}
                >
                    <Upload className="mr-2 h-4 w-4" />
                    {label}
                </Button>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Import Data</DialogTitle>
                        <DialogDescription>
                            Follow the instructions below to import your data using a CSV file.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2">
                                <FileText className="h-4 w-4 text-blue-500" />
                                Step 1: Download Template
                            </h4>
                            <p className="text-sm text-muted-foreground">
                                Get a sample CSV file with the correct headers and format.
                            </p>
                            <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="w-full">
                                <Download className="mr-2 h-4 w-4" /> Download CSV Template
                            </Button>
                        </div>

                        <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2">
                                <Upload className="h-4 w-4 text-green-500" />
                                Step 2: Upload File
                            </h4>
                            <p className="text-sm text-muted-foreground">
                                Upload your populated CSV file to import records.
                            </p>
                            <Button
                                onClick={triggerFileSelect}
                                disabled={importing}
                                className="w-full"
                            >
                                {importing ? 'Importing...' : 'Select CSV File'}
                            </Button>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
