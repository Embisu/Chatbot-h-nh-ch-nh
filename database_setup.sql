-- Kích hoạt extension vector của Postgres
create extension if not exists vector;

-- Tạo bảng knowledge_base để lưu nội dung crawl được
create table if not exists public.knowledge_base (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  title text,
  content text not null,
  embedding vector(1536), -- text-embedding-3-small uses 1536 dimensions
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tắt RLS hoặc tạo Policy cho phép truy cập đầy đủ (vì đây là chatbot public lấy thông tin public)
alter table public.knowledge_base enable row level security;

create policy "Allow insert from anon"
  on public.knowledge_base for insert
  to anon
  with check (true);

create policy "Allow select from anon"
  on public.knowledge_base for select
  to anon
  using (true);

create policy "Allow delete from admin"
  on public.knowledge_base for delete
  to authenticated
  using (true);

-- Hàm thực thi Similarity Search (Tìm kiếm gần đúng)
create or replace function match_knowledge (
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  url text,
  title text,
  content text,
  similarity float
)
language plpgsql stable
as $$
begin
  return query
  select
    knowledge_base.id,
    knowledge_base.url,
    knowledge_base.title,
    knowledge_base.content,
    1 - (knowledge_base.embedding <=> query_embedding) as similarity
  from knowledge_base
  where 1 - (knowledge_base.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
end;
$$;
