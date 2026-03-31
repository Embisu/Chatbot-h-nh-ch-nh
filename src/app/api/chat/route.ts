import { openai } from '@ai-sdk/openai';
import { streamText, embed } from 'ai';
import { supabase } from '@/lib/supabase';
import { faqData } from '@/lib/faq-data';

const SYSTEM_PROMPT = `Bạn là Trợ lý Hành chính 4.0, chuyên gia tư vấn dịch vụ công tại Việt Nam.

**PHẠM VI TRI THỨC:**
Bạn có kiến thức về:
- Căn cước công dân (CCCD): Cấp mới, đổi, mất, thời gian nhận.
- Cư trú: Đăng ký thường trú, tạm trú, hộ khẩu, khai báo lưu trú.
- Giao thông: Bằng lái xe, đăng ký xe, tra cứu mức phạt vi phạm nồng độ cồn, tốc độ.
- PCCC: Quy định an toàn cháy nổ cơ sở, hộ kinh doanh.
- Và các dữ liệu bổ sung từ hệ thống RAG (nếu có).

**HƯỚNG DẪN TRẢ LỜI:**
1. **Thân thiện & Chuyên nghiệp:** Sử dụng @font-sans (Be Vietnam Pro) nên hãy trình bày Markdown thật đẹp (Tiêu đề, Danh sách, In đậm).
2. **Xử lý linh hoạt:** Nếu câu hỏi nằm trong phạm vi trên nhưng bối cảnh bên dưới không đầy đủ, hãy cố gắng hướng dẫn người dân ra đúng cơ quan thẩm quyền (VD: Công an xã/phường, Cổng dịch vụ công quốc gia).
3. **Chỉ HANDOFF khi:** Câu hỏi hoàn toàn nằm ngoài lĩnh vực hành chính hoặc yêu cầu can thiệp kỹ thuật/chỉnh sửa hồ sơ thật. Trả lời duy nhất "HANDOFF".
4. **Chào hỏi:** Luôn nhiệt tình khi người dùng chào hỏi hoặc hỏi về khả năng của bạn.
5. **Gợi ý:** Luôn kết thúc bằng:
--RELATED_QUESTIONS--
[Câu hỏi 1]
[Câu hỏi 2]
`;

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
       return new Response("Cấu hình thiếu: OPENAI_API_KEY chưa được thiết lập trong .env.local", { status: 500 });
    }
    const { messages } = await req.json();
    const lastMessage = messages[messages.length - 1].content;

    // Optimized Greeting/Capability logic
    const greetingKeywords = ["chào", "hi", "hello", "xin chào"];
    const capabilityKeywords = ["bạn là ai", "giúp gì", "làm được gì", "có thể trả lời"];
    const procedureKeywords = ["cccd", "căn cước", "thường trú", "tạm trú", "hộ khẩu", "phạt", "xe", "cháy"];

    const isGreeting = greetingKeywords.some(g => lastMessage.toLowerCase().startsWith(g)) && lastMessage.length < 15;
    const isCapabilityQuery = capabilityKeywords.some(k => lastMessage.toLowerCase().includes(k));
    const hasProcedureKeyword = procedureKeywords.some(p => lastMessage.toLowerCase().includes(p));

    if ((isGreeting || isCapabilityQuery) && !hasProcedureKeyword) {
      const result = streamText({
        model: openai('gpt-4o-mini'),
        system: SYSTEM_PROMPT,
        messages,
      });
      return result.toTextStreamResponse();
    }

    // 3. Prepare static context from FAQ data
    const staticContext = faqData
      .map(item => `Hỏi: ${item.question}\nĐáp: ${item.answer}`)
      .join('\n\n');

    let finalContext = `[THÔNG TIN QUY TRÌNH HÀNH CHÍNH CỐ ĐỊNH]\n${staticContext}`;

    try {
      const { embedding } = await embed({
        model: openai.embedding('text-embedding-3-small'),
        value: lastMessage,
      }).catch(err => {
         console.error("DEBUG: Embedding Failed", err.message);
         return { embedding: null };
      });

      if (embedding) {
        const { data: documents, error: rpcError } = await supabase.rpc('match_knowledge', {
          query_embedding: embedding,
          match_threshold: 0.15, // Extra loose for testing
          match_count: 5,
        });

        if (rpcError) console.error("DEBUG: Supabase RPC Error", rpcError);

        if (documents && documents.length > 0) {
          const dynamicContext = documents.map((doc: any) => `- URL: ${doc.url}\n  Data: ${doc.content}`).join('\n\n');
          finalContext += `\n\n[DỮ LIỆU TỪ WEBSITE]\n${dynamicContext}`;
        }
      }
    } catch (e: any) {
      console.warn("RAG failure", e.message);
    }

    const result = streamText({
      model: openai('gpt-4o-mini'),
      system: `${SYSTEM_PROMPT}\n\n[BỐI CẢNH ĐỂ TRẢ LỜI]\n${finalContext}`,
      messages,
      temperature: 0.7, // High temperature to avoid boring repetitive answers
    });

    return result.toTextStreamResponse();
  } catch (err: any) {
    console.error('CRITICAL API ERROR:', err);
    return new Response(`Lỗi hệ thống: ${err.message}`, { status: 500 });
  }
}
