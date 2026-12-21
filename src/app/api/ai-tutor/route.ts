import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import curriculum from '@/data/curriculum.json';
import { aiResponseSchema, validateAiResponse } from '@/lib/ai-tutor';
import { createClient } from '@/lib/supabase/server';

const requestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  lessonId: z.string().regex(/^topik2-day-[0-9]{1,3}$/),
  lessonDay: z.number().int().min(1).max(142),
  activityType: z.enum(['vocabulary','grammar','reading','listening','writing','practice','quiz']),
  selectedAnswer: z.string().max(1000).optional(),
  correctAnswer: z.string().max(1000).optional(),
  previousMistakes: z.array(z.string().max(500)).max(20).optional(),
  targetLevel: z.enum(['TOPIK 3','TOPIK 4']).optional(),
  writingQuestion: z.union([z.literal(53), z.literal(54)]).optional(),
});

const buckets = new Map<string, number[]>();
const windowMs = 60_000;
const maxRequests = 20;

function rateAllowed(key: string) {
  const now = Date.now();
  const list=(buckets.get(key)||[]).filter((time)=>now-time<windowMs);
  list.push(now); buckets.set(key,list);
  return list.length<=maxRequests;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body=await request.json(); } catch { return NextResponse.json({error:'invalid JSON payload'}, {status:400}); }
  const parsed=requestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({error:'invalid AI tutor request',issues:parsed.error.issues.map((i)=>i.code)}, {status:400});

  const lesson=curriculum[parsed.data.lessonDay-1];
  if (!lesson || lesson.id!==parsed.data.lessonId) return NextResponse.json({error:'lesson context mismatch'}, {status:400});

  const ip=request.headers.get('x-forwarded-for')||'local';
  if (!rateAllowed(ip)) return NextResponse.json({error:'rate limit exceeded',retryAfterSeconds:60}, {status:429});

  const apiKey=process.env.AI_API_KEY||process.env.OPENAI_API_KEY;
  const provider=process.env.AI_PROVIDER||'mock';

  if (!apiKey || provider==='mock') {
    const mock = {
      title: 'Phản hồi trợ lý giả lập',
      answer: `Đây là phản hồi phát triển cho hoạt động ${parsed.data.activityType}. Nội dung được tạo dựa trên ngữ cảnh bài học “${lesson.title}”; không phải kết quả suy luận từ một nhà cung cấp AI thật. Hãy tự kiểm tra lại ngữ pháp, từ vựng và đáp án trước khi học.`,
      explanation: parsed.data.selectedAnswer ? `Bạn đã chọn “${parsed.data.selectedAnswer}”. Hãy đối chiếu với đáp án có trong bài và kiểm tra giải thích trong phần bài học.` : 'Không có đáp án được cung cấp trước khi bạn trả lời. Hãy phân tích thông tin trong bài trước.',
      labels: ['AI_GENERATED','PROVISIONAL_CONTENT'],
      generatedExercise: parsed.data.activityType==='practice'||parsed.data.activityType==='quiz' ? {
        prompt: `Bài luyện tập AI phát triển: chọn nội dung phù hợp với chủ đề ${lesson.subtitle}.`,
        options: ['Lựa chọn A','Lựa chọn B','Lựa chọn C','Lựa chọn D'],
        correctAnswer: 'Lựa chọn A',
        explanation: 'Dữ liệu này là mock; đáp án không đại diện cho bài kiểm tra TOPIK chính thức.',
      }:undefined,
    };
    const validation=validateAiResponse(mock);
    if (!validation.success) return NextResponse.json({error:'mock response failed structured validation'}, {status:500});
    return NextResponse.json({source:'development-mock',provider:'none',response:validation.data});
  }

  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if (!user) return NextResponse.json({error:'authentication required'}, {status:401});

  try {
    const providerUrl=process.env.AI_PROVIDER_URL||'https://api.openai.com/v1/chat/completions';
    const model=process.env.AI_MODEL||'gpt-4o-mini';
    const context={lessonId:lesson.id,lessonDay:lesson.day,activityType:parsed.data.activityType,title:lesson.title,selectedAnswer:parsed.data.selectedAnswer,correctAnswer:parsed.data.correctAnswer,previousMistakes:parsed.data.previousMistakes?.slice(0,5),targetLevel:parsed.data.targetLevel||'TOPIK 3'};
    const system='Bạn là trợ lý TOPIK II cho người Việt. Chỉ giải thích dựa trên ngữ cảnh được cung cấp. Không bịa câu nguồn, đáp án hay điểm thi. Đánh dấu mọi bài tập là AI_GENERATED. Với writing, không công bố điểm TOPIK chính thức.';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),30000);
    const response=await fetch(providerUrl,{method:'POST',headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify({question:parsed.data.message,context})}],response_format:{type:'json_object'}}),signal:controller.signal});
    clearTimeout(timeout);
    if (!response.ok) return NextResponse.json({error:'AI provider request failed',status:response.status}, {status:502});
    const payload=await response.json() as {choices?:Array<{message?:{content?:string}}>};
    const content=payload.choices?.[0]?.message?.content;
    if (!content) return NextResponse.json({error:'AI provider returned no structured content'}, {status:502});
    let parsedContent:unknown;
    try { parsedContent=JSON.parse(content); } catch { return NextResponse.json({error:'AI provider returned malformed JSON'}, {status:502}); }
    const validation=aiResponseSchema.safeParse(parsedContent);
    if (!validation.success) return NextResponse.json({error:'AI response failed structured validation'}, {status:502});
    return NextResponse.json({source:'provider',provider,model,response:{...validation.data,labels:[...new Set([...(validation.data.labels||[]),'AI_GENERATED'])]}});
  } catch (error) {
    return NextResponse.json({error:'AI provider timeout or unavailable'}, {status:504});
  }
}
