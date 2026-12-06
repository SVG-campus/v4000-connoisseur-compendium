import { get, put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const BLOB_PATH = "edits/v4000_compendium_state.json";
const LOCAL_PATH = path.join(process.cwd(), ".compendium_state.json");

async function readState() {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const res = await get(BLOB_PATH, { access: "private", useCache: false });
      if (res && res.statusCode === 200 && res.stream) {
        return JSON.parse(await new Response(res.stream).text());
      }
    } catch {
      // fall through
    }
  }
  if (fs.existsSync(LOCAL_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(LOCAL_PATH, "utf-8"));
    } catch {
      // ignore
    }
  }
  return { customEntries: [], domainNotes: {}, updatedAt: new Date().toISOString() };
}

export async function GET() {
  const state = await readState();
  return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const next = {
      customEntries: body.customEntries || [],
      domainNotes: body.domainNotes || {},
      updatedAt: new Date().toISOString(),
    };
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await put(BLOB_PATH, JSON.stringify(next, null, 2), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
    } else {
      fs.writeFileSync(LOCAL_PATH, JSON.stringify(next, null, 2), "utf-8");
    }
    return NextResponse.json(next, { headers: { "Cache-Control": "no-store" } });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Save failed", detail: String(err) }, { status: 500 });
  }
}
