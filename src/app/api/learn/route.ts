import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import * as cheerio from 'cheerio';
import { openai } from '@ai-sdk/openai';
import { embedMany } from 'ai';

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // 1. Fetch website content
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove noise
    $('script, style, nav, footer, header').remove();
    
    const title = $('title').text() || 'Unknown Title';
    const text = $('body').text().replace(/\s+/g, ' ').trim();

    // 2. Naive Chunking
    const chunks = [];
    for (let i = 0; i < text.length; i += 1000) {
      chunks.push(text.slice(i, i + 1000));
    }

    if (chunks.length === 0) {
      return NextResponse.json({ error: 'No text extracted' }, { status: 400 });
    }

    // 3. Generate embeddings
    const { embeddings } = await embedMany({
      model: openai.embedding('text-embedding-3-small'),
      values: chunks,
    });

    // 4. Save to Database
    const dbRows = chunks.map((chunk, index) => ({
      url,
      title,
      content: chunk,
      embedding: embeddings[index]
    }));

    const { error } = await supabase.from('knowledge_base').insert(dbRows);
    if (error) throw error;

    return NextResponse.json({ message: 'Success', chunksAdded: chunks.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
