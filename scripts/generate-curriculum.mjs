import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outputDir = path.join(root, 'content', 'lessons');
const archive = path.join(root, 'src', 'data', 'curriculum.json');
fs.mkdirSync(outputDir, { recursive: true });

const themes = [
  { topic: '일상 생활', vi: 'Cuộc sống hàng ngày', vocab: [['일과','một ngày sinh hoạt'],['습관','thói quen'],['약속','cuộc hẹn'],['출발하다','khởi hành'],['도착하다','đến nơi'],['준비하다','chuẩn bị'],['바쁘다','bận rộn'],['여유','thời gian rảnh'],['지속하다','duy trì'],['계획하다','lập kế hoạch'],['실천하다','thực hiện'],['조절하다','điều chỉnh'],['규칙적이다','có tính quy luật'],['피곤하다','mệt'],['휴식','nghỉ ngơi'],['효과','hiệu quả'],['환경','môi trường'],['상태','trạng thái'],['변화','thay đổi'],['관리하다','quản lý']] },
  { topic: '가족과 관계', vi: 'Gia đình và các mối quan hệ', vocab: [['가족','gia đình'],['세대','thế hệ'],['형제','anh chị em'],['서로','lẫn nhau'],['의견','ý kiến'],['갈등','xung đột'],['이해하다','thấu hiểu'],['배려하다','quan tâm'],['존중하다','tôn trọng'],['협력하다','hợp tác'],['친절하다','tử tế'],['감사하다','cảm kích'],['신뢰','niềm tin'],['약속하다','hứa'],['관계','mối quan hệ'],['소통','giao tiếp'],['갈등하다','xung đột'],['표현하다','diễn đạt'],['도와주다','giúp đỡ'],['참견하다','can thiệp']] },
  { topic: '교육과 공부', vi: 'Giáo dục và học tập', vocab: [['수업','buổi học'],['강의','bài giảng'],['출석하다','điểm danh'],['과제','bài tập'],['발표하다','thuyết trình'],['복습하다','ôn lại'],['예습하다','xem trước'],['집중하다','tập trung'],['암기하다','ghi nhớ'],['이해하다','hiểu'],['질문하다','đặt câu hỏi'],['토론하다','thảo luận'],['성적','thành tích'],['목표','mục tiêu'],['합격하다','đỗ'],['시험','kỳ thi'],['준비하다','chuẩn bị'],['효율적이다','hiệu quả'],['계속하다','tiếp tục'],['성취하다','đạt được']] },
  { topic: '직장과 경력', vi: 'Công việc và sự nghiệp', vocab: [['회사','công ty'],['업무','công việc'],['직원','nhân viên'],['회의','cuộc họp'],['계약','hợp đồng'],['마감','hạn chót'],['보고하다','báo cáo'],['협상하다','đàm phán'],['책임','trách nhiệm'],['결과','kết quả'],['능력','năng lực'],['경력','kinh nghiệm'],['지원하다','ứng tuyển'],['채용하다','tuyển dụng'],['승진하다','thăng tiến'],['퇴근하다','tan tầm'],['근무하다','làm việc'],['동료','đồng nghiệp'],['평가하다','đánh giá'],['개선하다','cải thiện']] },
  { topic: '경제와 소비', vi: 'Kinh tế và tiêu dùng', vocab: [['소비','chi tiêu'],['상품','hàng hóa'],['가격','giá'],['할인','giảm giá'],['구매하다','mua'],['선택하다','lựa chọn'],['비용','chi phí'],['예산','ngân sách'],['절약하다','tiết kiệm'],['수입','thu nhập'],['지출','chi tiêu'],['품질','chất lượng'],['필요하다','cần'],['비교하다','so sánh'],['환불하다','hoàn tiền'],['계약하다','ký hợp đồng'],['주문하다','đặt hàng'],['배송하다','giao hàng'],['교환하다','đổi'],['후기','đánh giá']] },
  { topic: '문화와 예술', vi: 'Văn hóa và nghệ thuật', vocab: [['문화','văn hóa'],['전통','truyền thống'],['예술','nghệ thuật'],['공연','buổi biểu diễn'],['전시','triển lãm'],['작품','tác phẩm'],['관객','khán giả'],['감상하다','cảm thụ'],['체험하다','trải nghiệm'],['축제','lễ hội'],['기념하다','kỷ niệm'],['대표하다','đại diện'],['유적','di tích'],['보존하다','bảo tồn'],['인상','ấn tượng'],['비교하다','so sánh'],['참여하다','tham gia'],['창작하다','sáng tạo'],['특징','đặc điểm'],['공유하다','chia sẻ']] },
  { topic: '환경과 미래', vi: 'Môi trường và tương lai', vocab: [['환경','môi trường'],['자원','tài nguyên'],['오염','ô nhiễm'],['재활용','tái chế'],['에너지','năng lượng'],['기후','khí hậu'],['탄소','carbon'],['보호하다','bảo vệ'],['절약하다','tiết kiệm'],['기술','công nghệ'],['발전하다','phát triển'],['변화하다','thay đổi'],['예측하다','dự đoán'],['지속하다','duy trì'],['위기','khủng hoảng'],['대책','biện pháp'],['실험하다','thí nghiệm'],['공해','ô nhiễm'],['친환경','thân thiện môi trường'],['미래','tương lai']] },
  { topic: '사회와 제도', vi: 'Xã hội và hệ thống', vocab: [['사회','xã hội'],['제도','thể chế'],['규정','quy định'],['국민','công dân'],['의무','nghĩa vụ'],['권리','quyền'],['복지','phúc lợi'],['지원하다','hỗ trợ'],['신청하다','đăng ký'],['참여하다','tham gia'],['의견','ý kiến'],['평등','bình đẳng'],['안전','an toàn'],['공공','công cộng'],['분쟁','tranh chấp'],['정책','chính sách'],['실시하다','thực thi'],['효과','hiệu quả'],['변화','thay đổi'],['책임','trách nhiệm']] },
  { topic: '과학과 기술', vi: 'Khoa học và công nghệ', vocab: [['과학','khoa học'],['기술','công nghệ'],['데이터','dữ liệu'],['연구하다','nghiên cứu'],['실험','thí nghiệm'],['개발하다','phát triển'],['혁신','đổi mới'],['인공지능','trí tuệ nhân tạo'],['자동화','tự động hóa'],['효율','hiệu quả'],['보안','bảo mật'],['개인정보','thông tin cá nhân'],['기능','chức năng'],['활용하다','vận dụng'],['접속하다','truy cập'],['다운로드하다','tải xuống'],['설치하다','cài đặt'],['오류','lỗi'],['성능','hiệu suất'],['도구','công cụ']] },
  { topic: '여행과 교통', vi: 'Du lịch và giao thông', vocab: [['여행','du lịch'],['예약하다','đặt trước'],['관광하다','tham quan'],['숙소','chỗ ở'],['항공편','chuyến bay'],['교통','giao thông'],['노선','tuyến'],['환승하다','đổi chuyến'],['출발하다','khởi hành'],['도착하다','đến'],['분실하다','làm mất'],['안내하다','hướng dẫn'],['표지판','biển báo'],['소지품','hành lý'],['예정하다','dự kiến'],['취소하다','hủy'],['이용하다','sử dụng'],['경로','tuyến đường'],['준비물','vật dụng'],['현지','địa phương']] },
  { topic: '건강과 심리', vi: 'Sức khỏe và tâm lý', vocab: [['건강','sức khỏe'],['운동하다','tập thể dục'],['증상','triệu chứng'],['진료하다','khám'],['예방하다','phòng ngừa'],['치료하다','điều trị'],['약','thuốc'],['수면','giấc ngủ'],['스트레스','căng thẳng'],['긴장하다','lo lắng'],['안정하다','ổn định'],['식습관','thói quen ăn uống'],['영양','dinh dưỡng'],['면역','miễn dịch'],['회복하다','phục hồi'],['생활하다','sống'],['증가하다','tăng'],['감소하다','giảm'],['의지','ý chí'],['습관','thói quen']] },
  { topic: '대중매체와 정보', vi: 'Truyền thông và thông tin', vocab: [['뉴스','tin tức'],['기사','bài báo'],['방송','chương trình phát sóng'],['정보','thông tin'],['인터넷','internet'],['출처','nguồn'],['사실','sự thật'],['의견','ý kiến'],['보도하다','đưa tin'],['분석하다','phân tích'],['비판하다','phê bình'],['설명하다','giải thích'],['확인하다','xác nhận'],['오해','hiểu lầm'],['소문','tin đồn'],['확산하다','lan truyền'],['신뢰하다','tin cậy'],['편집하다','biên tập'],['내용','nội dung'],['평가하다','đánh giá']] }
];

const grammarBank = [
  ['-(으)ㄹ수록','Càng … càng…','계획을 자주 세울수록 실천하기 쉬워집니다.','Càng lập kế hoạch thường xuyên, việc thực hiện càng dễ.'],
  ['-아/어 놓다','Kết quả giữ/trạng thái sau hành động','자료를 미리 찾아 놓으면 발표가 수월합니다.','Nếu chuẩn bị tài liệu trước, bài thuyết trình thuận lợi hơn.'],
  ['-기 위해서','Để làm…','효과를 높이기 위해 매일 기록합니다.','Để tăng hiệu quả, tôi ghi chép mỗi ngày.'],
  ['-는 데','Trong việc… / vào lúc…','새 습관을 만드는 데 시간이 필요합니다.','Cần thời gian để tạo thói quen mới.'],
  ['-(으)면서','Vừa… vừa…','문제를 분석하면서 해결 방법을 찾습니다.','Trong khi phân tích vấn đề, tôi tìm cách giải quyết.'],
  ['-고 나서','Sau khi…','자료를 읽고 나서 의견을 정리합니다.','Sau khi đọc tài liệu, tôi sắp xếp ý kiến.'],
  ['-(으)ㄴ/는 반면에','Trong khi… mặt khác…','장점이 있는 반면에 한계도 있습니다.','Trong khi có ưu điểm, cũng có hạn chế.'],
  ['-더니','Mới rồi… và nhận ra…','조금 더 자주 보더니 실력이 늘었습니다.','Lần gần đây tiếp xúc nhiều hơn, tôi nhận ra trình độ tiến bộ.'],
  ['-게 되다','Trở nên… / rơi vào tình huống…','매일 연습하게 되었습니다.','Tôi đã trở nên luyện tập mỗi ngày.'],
  ['-(으)려면','Muốn… thì…','목표를 이루려면 계획이 필요합니다.','Muốn đạt mục tiêu thì cần có kế hoạch.'],
  ['-는 바람에','Vì… (kết quả ngoài ý muốn)','비가 오는 바람에 행사를 취소했습니다.','Do trời mưa nên buộc phải hủy sự kiện.'],
  ['-았/었더라면','Nếu đã… thì đã…','미리 준비했더라면 더 좋았을 것입니다.','Nếu đã chuẩn bị sớm thì đã tốt hơn.'],
  ['-는다면','Nếu… thì…','참여한다면 규칙을 먼저 확인하세요.','Nếu tham gia, hãy kiểm tra quy tắc trước.'],
  ['-는 대신에','Thay vì… / đổi lại…','여행 대신 지역 행사를 선택했습니다.','Thay vì đi du lịch, tôi chọn sự kiện địa phương.'],
  ['-(으)ㄹ 뿐만 아니라','Không chỉ… mà còn…','기록할 뿐만 아니라 매주 검토합니다.','Không chỉ ghi chép mà còn xem lại hàng tuần.'],
  ['-아/어 보니','Sau khi thử… nhận ra…','실천해 보니 습관이 중요합니다.','Sau khi thử thực hiện, tôi nhận ra thói quen quan trọng.'],
  ['-(으)ㄹ까 봐','Lo rằng…','늦을까 봐 일찍 출발했습니다.','Lo sợ sẽ muộn nên tôi khởi hành sớm.'],
  ['-기는커녕','Đừng nói đến… còn…','읽기는커녕 단어도 기억하지 못했습니다.','Đừng nói đến đọc, thậm chí tôi không nhớ từ.'],
  ['-고 말다','Cuối cùng đã… (ngoài ý muốn)','소식을 늦게 알고 말았습니다.','Cuối cùng tôi biết tin hơi muộn.'],
  ['-(으)ㄹ지라도','Cho dù… vẫn…','힘들지라도 꾸준히 참여하겠습니다.','Cho dù khó, tôi vẫn tham gia đều đặn.'],
  ['-는 한','Miễn là… / với điều kiện…','노력하는 한 포기하지 않습니다.','Miễn là nỗ lực thì tôi không bỏ cuộc.'],
  ['-을 따름이다','Chỉ có thể… / chính là…','도움을 요청할 따름입니다.','Chỉ còn cách yêu cầu sự hỗ trợ.'],
  ['-(으)므로','Vì… nên…','여유가 없으므로 계획을 간소화했습니다.','Vì không có thời gian nên tôi rút gọn kế hoạch.'],
  ['-는 김에','Nhân tiện…','마실 김에 주변도 정리했습니다.','Nhân lúc đi uống nước, tôi dọn cả khu xung quanh.']
];

const start = new Date(Date.UTC(2026, 11, 10));
const addDays = (n) => new Date(start.getTime() + n * 86400000);
const iso = (d) => d.toISOString().slice(0, 10);
const allLessons = [];

for (let i = 0; i < 142; i++) {
  const day = i + 1;
  const theme = themes[i % themes.length];
  const phase = day <= 20 ? 1 : day <= 45 ? 2 : day <= 70 ? 3 : day <= 95 ? 4 : day <= 120 ? 5 : 6;
  const review = day % 7 === 0 || day === 20 || day === 45 || day === 70 || day === 95 || day === 120 || day === 142;
  const vocabCount = review ? 15 : 20;
  const vocab = [];
  for (let j = 0; j < vocabCount; j++) {
    const source = theme.vocab[(i * 3 + j) % theme.vocab.length];
    vocab.push({ korean: source[0], vietnamese: source[1], example: `${source[0]}을/를 상황에 맞게 사용해 보세요.`, exampleVietnamese: `Hãy sử dụng ${source[1]} phù hợp với tình huống.`, masteryTarget: 80 });
  }

  const grammarCount = phase >= 5 ? 4 : review ? 2 : 3;
  const grammar = [];
  for (let j = 0; j < grammarCount; j++) grammar.push({
    pattern: grammarBank[(i * 2 + j) % grammarBank.length][0],
    vietnamese: grammarBank[(i * 2 + j) % grammarBank.length][1],
    example: grammarBank[(i * 2 + j) % grammarBank.length][2],
    exampleVietnamese: grammarBank[(i * 2 + j) % grammarBank.length][3],
    explanation: `Cấu trúc được dùng để mô tả quan hệ logic hoặc trạng thái trong chủ đề “${theme.vi}”.`
  });

  const level = phase <= 2 ? 'TOPIK 3 foundation' : phase <= 5 ? 'TOPIK 3-4 intermediate' : 'TOPIK 4 advanced';
  const readingKorean = `최근에는 ${theme.topic}에 대한 관심이 높아지고 있습니다. 사람들은 자신의 경험과 자료를 비교하면서 더 나은 선택을 찾고 있습니다. 특히 계획을 세우고 꾸준히 실천하는 것이 중요한 요소로 꼽힙니다. 하지만 상황에 따라 사람마다 필요한 방법이 다를 수 있으므로 한 가지 방법만 고집하기보다는 여러 가능성을 확인하는 태도가 필요합니다.`;
  const readingVietnamese = `Gần đây, sự quan tâm đến ${theme.vi} đang tăng lên. Mọi người tìm kiếm lựa chọn tốt hơn bằng cách so sánh kinh nghiệm và dữ liệu của mình. Việc lập kế hoạch và thực hiện đều đặn được xem là yếu tố quan trọng. Tuy nhiên, phương pháp cần thiết có thể khác nhau tùy tình huống, vì vậy cần xem xét nhiều khả năng thay vì bám vào một cách duy nhất.`;

  const listeningTranscript = `오늘의 주제는 ${theme.topic}입니다. 작은 습관을 만들고 매주 점검하면 목표를 실천하는 데 도움이 됩니다. 어려운 점이 있으면 같은 상황의 다른 경험을 참고하고 필요한 지원을 요청하세요.`;
  const listeningTranslation = `Chủ đề hôm nay là ${theme.vi}. Việc tạo thói quen nhỏ và kiểm tra mỗi tuần giúp thực hiện mục tiêu dễ hơn. Nếu gặp khó khăn, hãy tham khảo kinh nghiệm trong tình huống tương tự và yêu cầu hỗ trợ cần thiết.`;

  const writingTask = phase >= 6 && day % 3 === 0
    ? { question: 54, type: 'argumentative', prompt: `Sử dụng khoảng 700–1000 chữ để trình bày quan điểm về chủ đề liên quan đến ${theme.vi}.`, rubric: ['Cấu trúc rõ ràng','Lập luận có căn cứ','Ngữ pháp TOPIK trung cao','Sắp xếp ý mạch lạc','Khoảng 700–1000 chữ'] }
    : phase >= 4
      ? { question: day % 2 === 0 ? 53 : 52, type: day % 2 === 0 ? 'data_description' : 'explanatory', prompt: `Viết khoảng 200–300 chữ phân tích hoặc giải thích chủ đề ${theme.vi} bằng tiếng Hàn.`, rubric: ['Trả lời đúng chủ đề','Sử dụng dữ liệu/so sánh hợp lý','Cấu trúc 3 phần','Ngữ pháp chính xác','Khoảng 200–300 chữ'] }
    : { question: 51, type: 'personal', prompt: `Viết một đoạn khoảng 100–200 chữ giới thiệu trải nghiệm của bạn liên quan đến ${theme.vi}.`, rubric: ['Phù hợp chủ đề','Câu liên kết rõ','Dùng ít nhất 3 cấu trúc đã học','Không lặp ý','Khoảng 100–200 chữ'] };

  const practiceQuestions = Array.from({ length: 8 }, (_, q) => {
    const g = grammar[q % grammar.length];
    const skill = q < 2 ? 'grammar' : q < 4 ? 'reading' : q < 6 ? 'listening' : 'vocabulary';
    let options;
    let correctAnswer;
    if (skill === 'vocabulary') {
      const word = vocab[q % vocab.length];
      options = [word.vietnamese, vocab[(q + 5) % vocab.length].vietnamese, vocab[(q + 9) % vocab.length].vietnamese, vocab[(q + 13) % vocab.length].vietnamese];
      correctAnswer = word.vietnamese;
    } else if (skill === 'grammar') {
      options = [g.pattern, grammarBank[(i + q + 4) % grammarBank.length][0], grammarBank[(i + q + 9) % grammarBank.length][0], grammarBank[(i + q + 14) % grammarBank.length][0]];
      correctAnswer = g.pattern;
    } else if (skill === 'reading') {
      options = ['Chỉ nên dùng một phương pháp','Lập kế hoạch và điều chỉnh theo tình huống','Không cần so sánh dữ liệu','Tránh mọi thay đổi'];
      correctAnswer = 'Lập kế hoạch và điều chỉnh theo tình huống';
    } else {
      options = ['Tạo thói quen nhỏ và kiểm tra thường xuyên','Không lập kế hoạch','Chỉ sử dụng một nguồn','Tránh yêu cầu hỗ trợ'];
      correctAnswer = 'Tạo thói quen nhỏ và kiểm tra thường xuyên';
    }
    return {
      id: `q-${day}-${q + 1}`,
      skill,
      prompt: skill === 'grammar' ? `Cấu trúc nào phù hợp nhất: “____는 습관이 중요합니다.”` : skill === 'reading' ? 'Đoạn đọc nhấn mạnh điều gì?' : skill === 'listening' ? 'Nội dung nghe đề xuất làm gì?' : `Từ nào có nghĩa gần với “${vocab[q % vocab.length].korean}”?`,
      options,
      correctAnswer,
      explanation: skill === 'grammar' ? `Cấu trúc ${g.pattern} phù hợp để diễn đạt nội dung ngữ pháp đã học.` : skill === 'reading' ? 'Ý chính là lập kế hoạch, thực hiện đều đặn và điều chỉnh theo tình huống.' : skill === 'listening' ? 'Nghe nhấn mạnh việc đặt thói quen nhỏ, kiểm tra định kỳ và tìm hỗ trợ.' : `“${vocab[q % vocab.length].korean}” có nghĩa là ${vocab[q % vocab.length].vietnamese}.`
    };
  });

  const lesson = {
    schemaVersion: '1.0',
    id: `topik2-day-${day}`,
    day,
    date: iso(addDays(i)),
    phase,
    title: review ? `Tuần ôn tập — ${theme.vi}` : theme.vi,
    subtitle: review ? 'Ôn tập có mục tiêu, spaced repetition và bài kiểm tra' : `Tập trung ${theme.topic}`,
    difficulty: level,
    sourceBasis: ['TOPIK Recipe TOPIK II — cấu trúc câu hỏi và chiến thuật', 'Nội dung học thuật gốc được xây dựng riêng cho hành trình này'],
    review,
    vocabulary: vocab,
    grammar,
    reading: { passageKorean: readingKorean, passageVietnamese: readingVietnamese, questions: [
      { id: `r-${day}-1`, prompt: 'Ý chính của đoạn văn là gì?', options: ['Chỉ nên dùng một phương pháp','Lập kế hoạch và điều chỉnh theo tình huống','Không cần so sánh dữ liệu','Tránh mọi thay đổi'], correctAnswer: 'Lập kế hoạch và điều chỉnh theo tình huống', explanation: 'Đoạn văn nhấn mạnh kế hoạch, thực hiện đều đặn và linh hoạt theo tình huống.' },
      { id: `r-${day}-2`, prompt: 'Điều gì được xem là yếu tố quan trọng?', options: ['Tìm lựa chọn tốt hơn','Tránh so sánh','Chỉ dựa vào may mắn','Không học hỏi'], correctAnswer: 'Tìm lựa chọn tốt hơn', explanation: 'So sánh kinh nghiệm và dữ liệu là một trong các biện pháp được đề cập.' }
    ] },
    listening: { transcriptKorean: listeningTranscript, transcriptVietnamese: listeningTranslation, audioUrl: `https://translate.google.com/translate_tts?ie=UTF-8&tl=ko&client=tw-ob&q=${encodeURIComponent(listeningTranscript)}`, questions: [
      { id: `l-${day}-1`, prompt: 'Người nói khuyên điều gì?', options: ['Tạo thói quen nhỏ và kiểm tra thường xuyên','Không lập kế hoạch','Chỉ sử dụng một nguồn','Tránh yêu cầu hỗ trợ'], correctAnswer: 'Tạo thói quen nhỏ và kiểm tra thường xuyên', explanation: 'Bản transcript đề xuất thói quen nhỏ và kiểm tra mỗi tuần.' }
    ] },
    writing: writingTask,
    practice: practiceQuestions,
    assessment: { passingCriteria: { vocabulary: 80, grammar: 80, reading: 70, listening: 70, writing: 'submittedAndRubricPasses', practice: 80, finalQuiz: 80 }, dailyQuiz: practiceQuestions.slice(-3).map((q) => ({ ...q, id: `quiz-${day}-${q.id}` })) }
  };
  allLessons.push(lesson);
  fs.writeFileSync(path.join(outputDir, `${String(day).padStart(3, '0')}.json`), JSON.stringify(lesson, null, 2));
}

fs.writeFileSync(archive, JSON.stringify(allLessons, null, 2));
console.log(JSON.stringify({ lessons: allLessons.length, firstDate: allLessons[0].date, lastDate: allLessons.at(-1).date, outputDir, archive }, null, 2));
