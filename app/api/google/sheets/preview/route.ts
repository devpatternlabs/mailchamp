import { NextRequest, NextResponse } from 'next/server';
import {
  extractSpreadsheetId,
  fetchGoogleSheetCSV,
  parseSheetRows,
  analyzeSheetData,
  unmarkSpreadsheetCleared,
} from '@/lib/google-sheets';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const url = searchParams.get('url');

    if (!url || !url.trim()) {
      return NextResponse.json({
        success: true,
        spreadsheetId: '',
        headers: ['Name', 'Mail ID', 'Company', 'Business Information', 'Website', 'Status'],
        rows: [],
        totalRows: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
        analysis: null,
        unconnected: true,
      });
    }

    const gid = searchParams.get('gid') || '0';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '25', 10);

    const spreadsheetId = extractSpreadsheetId(url);
    if (!spreadsheetId) {
      return NextResponse.json({ success: false, error: 'Invalid Google Sheet URL' }, { status: 400 });
    }

    const forceFresh = searchParams.get('forceFresh') === 'true';
    if (forceFresh) {
      unmarkSpreadsheetCleared(spreadsheetId);
    }

    const sheetResult = await fetchGoogleSheetCSV(spreadsheetId, gid);
    const csvContent = typeof sheetResult === 'string' ? sheetResult : sheetResult.csvText;
    const { headers, rows } = parseSheetRows(csvContent, spreadsheetId);
    const analysis = analyzeSheetData(spreadsheetId, url, rows);

    const startIndex = (page - 1) * pageSize;
    const paginatedRows = rows.slice(startIndex, startIndex + pageSize);

    return NextResponse.json({
      success: true,
      spreadsheetId,
      headers,
      rows: paginatedRows,
      totalRows: rows.length,
      page,
      pageSize,
      totalPages: Math.ceil(rows.length / pageSize),
      analysis,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
