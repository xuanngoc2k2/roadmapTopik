import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

const noteSchema=z.object({lessonId:z.string().regex(/^topik2-day-[0-9]{1,3}$/),questionId:z.string().min(1).max(160),submittedAnswer:z.string().max(1000),correctAnswer:z.string().max(1000).optional(),category:z.enum(['vocabulary','grammar','reading','listening','writing','question_requirements']),aiExplanation:z.string().max(12000)});

export async function GET(){
  if(!getSupabasePublicConfig()) return NextResponse.json({source:'development',notes:[],notice:'Development-only local error notes. Supabase is not configured.'});
  const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user)return NextResponse.json({error:'authentication required'},{status:401});
  const {data,error}=await supabase.from('error_notebook').select('*').eq('user_id',user.id).order('created_at',{ascending:false});
  if(error)return NextResponse.json({error:'could not load error notebook'},{status:500});
  return NextResponse.json({source:'server',notes:data||[]});
}

export async function POST(request:NextRequest){
  let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:'invalid JSON payload'},{status:400})}
  const parsed=noteSchema.safeParse(body);if(!parsed.success)return NextResponse.json({error:'invalid error note'}, {status:400});
  if(!getSupabasePublicConfig())return NextResponse.json({source:'development',saved:false,notice:'Development-only note. It was not synchronized.'});
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:'authentication required'},{status:401});
  const {error}=await supabase.from('error_notebook').upsert({user_id:user.id,lesson_id:parsed.data.lessonId,question_id:parsed.data.questionId,submitted_answer:parsed.data.submittedAnswer,correct_answer:parsed.data.correctAnswer||null,error_category:parsed.data.category,ai_explanation:parsed.data.aiExplanation},{onConflict:'user_id,lesson_id,question_id'});
  if(error)return NextResponse.json({error:'could not save error note'},{status:500});
  return NextResponse.json({source:'server',saved:true});
}
