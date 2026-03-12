import { Timestamp } from 'firebase/firestore';

export function convertToCSV<T extends Record<string, any>>(data: T[]): string {
    if (!data || data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvRows = [
        headers.join(','), // Header row
        ...data.map(row => {
            return headers.map(fieldName => {
                let value = row[fieldName];

                // Handle null/undefined
                if (value === null || value === undefined) {
                    return '';
                }

                // Handle Firestore Timestamps
                if (value instanceof Timestamp) {
                    return `"${value.toDate().toISOString()}"`;
                }

                // Handle standard Dates
                if (value instanceof Date) {
                    return `"${value.toISOString()}"`;
                }

                // Handle nested objects or arrays (simple JSON stringify for now)
                if (typeof value === 'object') {
                    return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
                }

                // Handle strings (escape quotes)
                if (typeof value === 'string') {
                    return `"${value.replace(/"/g, '""')}"`;
                }

                return String(value);
            }).join(',');
        })
    ];

    return csvRows.join('\n');
}

export function parseCSV(csvText: string): any[] {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim());
    const result = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;

        const values: string[] = [];
        let inQuotes = false;
        let currentValue = '';

        // Custom parser to handle quotes containing commas
        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                if (inQuotes && line[j + 1] === '"') {
                    // Escaped quote
                    currentValue += '"';
                    j++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                values.push(currentValue);
                currentValue = '';
            } else {
                currentValue += char;
            }
        }
        values.push(currentValue); // Push last value

        if (values.length !== headers.length) {
            console.warn(`Row ${i} skipped: header/value count mismatch`, { headers: headers.length, values: values.length });
            continue;
        }

        const obj: any = {};
        headers.forEach((header, index) => {
            let val = values[index];
            // Try to detect empty strings
            if (val === '') {
                obj[header] = null;
                return;
            }
            // Try to detect boolean
            if (val.toLowerCase() === 'true') obj[header] = true;
            else if (val.toLowerCase() === 'false') obj[header] = false;
            // Try to detect numbers (simple check)
            else if (!isNaN(Number(val)) && val.trim() !== '') obj[header] = Number(val);
            else obj[header] = val;
        });
        result.push(obj);
    }

    return result;
}

export function downloadCSV(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}
