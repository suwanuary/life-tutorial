import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import Confetti from 'react-confetti';
import { db } from './firebase';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, setDoc, getDoc } from 'firebase/firestore';
import { Clock, CheckCircle2, Circle, Trophy, ChevronLeft, ChevronRight, Calendar, Plus, X, Sparkles, GripVertical, FolderOpen, GraduationCap, BookOpen, Home, FileText, ExternalLink, CheckCircle, Info, ArrowLeft, Settings, HelpCircle, Edit3, Trash2, Link, Save, CalendarDays, Lock, Unlock, LogOut, Eye } from 'lucide-react';

// 관리자 비밀번호
const ADMIN_PASSWORD = "zzzacs1";

const TAGS = {
  공부: { emoji: '📝', bg: 'bg-blue-100', text: 'text-blue-600' },
  업무: { emoji: '💼', bg: 'bg-purple-100', text: 'text-purple-600' },
  일상: { emoji: '✨', bg: 'bg-emerald-100', text: 'text-emerald-600' },
  중요: { emoji: '🔥', bg: 'bg-rose-100', text: 'text-rose-600' },
};

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

const formatDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const formatDateKorean = (date) => `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;
const addDays = (date, days) => { const r = new Date(date); r.setDate(r.getDate() + days); return r; };
const isSameDay = (d1, d2) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
const isToday = (date) => isSameDay(date, new Date());

const PRESETS = {
  수강신청: { icon: GraduationCap, color: 'from-blue-500 to-blue-600', desc: '수강신청 준비 체크리스트', items: [
    { text: '수강신청 사이트 로그인 테스트', tag: '공부', dayOffset: 0, memo: '학교 포털 아이디/비밀번호 확인! 틀리면 잠기니까 미리 확인', link: '' },
    { text: 'PC방 vs 집 인터넷 속도 측정', tag: '중요', dayOffset: 0, memo: 'Fast.com에서 측정해서 더 빠른 곳 선택', link: 'https://fast.com' },
    { text: '희망 과목 리스트 작성', tag: '공부', dayOffset: 1, memo: '1순위~3순위 정리, 교수님 강의평 확인', link: '' },
    { text: '시간표 조합 미리 짜보기', tag: '공부', dayOffset: 2, memo: '에브리타임으로 시뮬레이션. 공강 팁: 월수금/화목 몰아넣기', link: 'https://everytime.kr' },
    { text: '장바구니 담기', tag: '중요', dayOffset: 3, memo: '본신청 2-3일 전. 학교 공지 확인!', link: '' },
    { text: '대기열 시스템 숙지', tag: '공부', dayOffset: 4, memo: '새로고침 금지! F5 누르면 다시 줄서야 함', link: '' },
    { text: '🎯 수강신청 D-Day!', tag: '중요', dayOffset: 7, memo: '10분 전 로그인! 과목코드 복사해두기', link: '' },
  ]},
  시험기간: { icon: BookOpen, color: 'from-purple-500 to-purple-600', desc: '시험 준비 체계적 플랜', items: [
    { text: '시험 범위 정리', tag: '공부', dayOffset: 0, memo: 'PPT, 필기노트 총정리', link: '' },
    { text: '스터디 그룹 일정 조율', tag: '업무', dayOffset: 0, memo: '같이 하면 모르는 거 바로 질문 가능', link: '' },
    { text: '도서관 좌석 예약', tag: '일상', dayOffset: 1, memo: '새벽에 예약 풀리니까 알람!', link: '' },
    { text: '기출문제 구하기', tag: '중요', dayOffset: 1, memo: '선배님들께 연락 or 학과 족보 카페', link: '' },
    { text: '1차 복습 완료', tag: '공부', dayOffset: 2, memo: '전체 범위 가볍게 훑기', link: '' },
    { text: '모의고사 풀어보기', tag: '중요', dayOffset: 4, memo: '실제 시험처럼 시간 재고 풀기', link: '' },
    { text: '컨디션 관리', tag: '일상', dayOffset: 5, memo: '시험 전날 밤샘 금지! 8시간 수면', link: '' },
  ]},
  자취시작: { icon: Home, color: 'from-emerald-500 to-emerald-600', desc: '자취 시작 필수 체크리스트', items: [
    { text: '계약서 꼼꼼히 확인', tag: '중요', dayOffset: 0, memo: '특약사항, 하자 있으면 사진 찍어두기!', link: '' },
    { text: '전입신고하기', tag: '중요', dayOffset: 1, memo: '정부24 온라인 가능. 14일 이내 필수!', link: 'https://gov.kr' },
    { text: '공과금 명의 변경', tag: '업무', dayOffset: 1, memo: '전기, 가스, 수도 각각 연락', link: '' },
    { text: '인터넷 설치 예약', tag: '일상', dayOffset: 2, memo: 'KT, SKT, LG 비교. 약정/위약금 확인', link: '' },
    { text: '기본 생필품 구매', tag: '일상', dayOffset: 2, memo: '휴지, 세제, 수건 등. 다이소 추천!', link: '' },
    { text: '비상 연락망 정리', tag: '중요', dayOffset: 4, memo: '관리실, 경찰서, 응급실 번호 저장', link: '' },
  ]},
};

const Toast = ({ message, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
      className={`px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 ${type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : type === 'error' ? 'bg-gradient-to-r from-rose-500 to-pink-500' : 'bg-gradient-to-r from-sky-500 to-cyan-500'} text-white`}>
      {type === 'success' ? <CheckCircle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
      <span className="font-medium">{message}</span>
    </motion.div>
  );
};

const TodoItem = ({ todo, onToggle, onDelete, onOpenDetail, isAdmin }) => {
  const tagConfig = TAGS[todo.tag] || TAGS['일상'];
  return (
    <Reorder.Item value={todo} id={todo.id} className="mb-3" whileDrag={{ scale: 1.02, boxShadow: '0 10px 40px rgba(0,0,0,0.15)' }} disabled={!isAdmin}>
      <div className={`group flex items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${todo.completed ? 'bg-gray-50 border-gray-100' : 'bg-white border-gray-100 hover:border-sky-200 hover:shadow-md'}`} onClick={() => onOpenDetail(todo)}>
        {isAdmin && <div className="flex-shrink-0 p-1 text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing touch-none" onClick={e => e.stopPropagation()}><GripVertical className="w-4 h-4" /></div>}
        <button onClick={e => { e.stopPropagation(); if(isAdmin) onToggle(todo.id); }} className="flex-shrink-0" disabled={!isAdmin}>
          {todo.completed ? <CheckCircle2 className="w-6 h-6 text-sky-500" /> : <Circle className={`w-6 h-6 ${isAdmin ? 'text-gray-300 group-hover:text-sky-400' : 'text-gray-300'}`} />}
        </button>
        <div className="flex-1 min-w-0">
          <p className={`font-medium truncate ${todo.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>{todo.text}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${tagConfig.bg} ${tagConfig.text}`}>{tagConfig.emoji} {todo.tag}</span>
            {(todo.memo || todo.link) && <span className="text-xs text-gray-400">• 상세정보</span>}
          </div>
        </div>
        {isAdmin && <button onClick={e => { e.stopPropagation(); onDelete(todo.id); }} className="flex-shrink-0 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-50 rounded-lg"><X className="w-4 h-4 text-rose-400" /></button>}
      </div>
    </Reorder.Item>
  );
};

const DetailPage = ({ todo, onClose, onUpdate, onDelete, isAdmin }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.text);
  const [editMemo, setEditMemo] = useState(todo.memo);
  const [editLink, setEditLink] = useState(todo.link);
  const [editTag, setEditTag] = useState(todo.tag);
  const tagConfig = TAGS[todo.tag] || TAGS['일상'];
  const handleSave = () => { onUpdate(todo.id, { text: editText, memo: editMemo, link: editLink, tag: editTag }); setIsEditing(false); };

  return (
    <motion.div initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed inset-0 bg-white z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white/80 backdrop-blur-lg border-b border-gray-100 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={onClose} className="flex items-center gap-2 text-gray-600 hover:text-gray-900"><ArrowLeft className="w-5 h-5" /><span className="font-medium">돌아가기</span></button>
          {isAdmin && (
            <div className="flex items-center gap-2">
              {isEditing ? <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-sky-500 text-white rounded-xl hover:bg-sky-600"><Save className="w-4 h-4" />저장</button>
                : <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200"><Edit3 className="w-4 h-4" />수정</button>}
              <button onClick={() => { onDelete(todo.id); onClose(); }} className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"><Trash2 className="w-5 h-5" /></button>
            </div>
          )}
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${todo.completed ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>{todo.completed ? '✅ 완료됨' : '⏳ 진행중'}</span>
          {isEditing ? <select value={editTag} onChange={e => setEditTag(e.target.value)} className="px-3 py-1.5 rounded-full text-sm font-medium border-2 border-gray-200 focus:outline-none focus:border-sky-400">{Object.keys(TAGS).map(t => <option key={t} value={t}>{TAGS[t].emoji} {t}</option>)}</select>
            : <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${tagConfig.bg} ${tagConfig.text}`}>{tagConfig.emoji} {todo.tag}</span>}
        </div>
        {isEditing ? <input type="text" value={editText} onChange={e => setEditText(e.target.value)} className="w-full text-3xl font-bold text-gray-900 mb-6 px-0 border-0 border-b-2 border-gray-200 focus:outline-none focus:border-sky-400 bg-transparent" />
          : <h1 className={`text-3xl font-bold mb-6 ${todo.completed ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{todo.text}</h1>}
        <div className="flex items-center gap-2 text-gray-500 mb-8 pb-8 border-b border-gray-100"><Calendar className="w-5 h-5" /><span>{formatDateKorean(new Date(todo.date))}</span></div>
        <div className="mb-8">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-4"><FileText className="w-5 h-5 text-sky-500" />메모</h2>
          {isEditing ? <textarea value={editMemo} onChange={e => setEditMemo(e.target.value)} placeholder="상세 내용이나 메모를 작성하세요..." rows={6} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400 resize-none text-gray-700 leading-relaxed" />
            : <div className="px-4 py-4 bg-gray-50 rounded-xl min-h-[120px]">{todo.memo ? <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{todo.memo}</p> : <p className="text-gray-400 italic">메모가 없습니다.</p>}</div>}
        </div>
        <div className="mb-8">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-4"><Link className="w-5 h-5 text-sky-500" />관련 링크</h2>
          {isEditing ? <input type="url" value={editLink} onChange={e => setEditLink(e.target.value)} placeholder="https://example.com" className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400" />
            : <div className="px-4 py-4 bg-gray-50 rounded-xl">{todo.link ? <a href={todo.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sky-500 hover:text-sky-600"><ExternalLink className="w-5 h-5" /><span className="underline">{todo.link}</span></a> : <p className="text-gray-400 italic">링크가 없습니다.</p>}</div>}
        </div>
      </div>
    </motion.div>
  );
};

const LoginModal = ({ onLogin, onClose }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const handleSubmit = () => {
    if (password === ADMIN_PASSWORD) { onLogin(); onClose(); }
    else { setError(true); setTimeout(() => setError(false), 2000); }
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Lock className="w-5 h-5 text-sky-500" />관리자 로그인</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">비밀번호</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="비밀번호 입력" className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-colors ${error ? 'border-rose-400 bg-rose-50' : 'border-gray-200 focus:border-sky-400'}`} autoFocus onKeyPress={e => e.key === 'Enter' && handleSubmit()} />
            {error && <p className="text-rose-500 text-sm mt-2">비밀번호가 틀렸습니다</p>}
          </div>
          <button onClick={handleSubmit} className="w-full py-4 bg-gradient-to-r from-sky-500 to-cyan-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all">로그인</button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const DDayModal = ({ dDay, onSave, onClose }) => {
  const [title, setTitle] = useState(dDay.title);
  const [date, setDate] = useState(dDay.date);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><CalendarDays className="w-5 h-5 text-sky-500" />D-Day 설정</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-gray-600 mb-2">이벤트 이름</label><input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="예: 수강신청, 시험, 면접..." className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400" /></div>
          <div><label className="block text-sm font-medium text-gray-600 mb-2">날짜 선택</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400" /></div>
          <button onClick={() => { onSave({ title, date }); onClose(); }} className="w-full py-4 bg-gradient-to-r from-sky-500 to-cyan-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all">저장하기</button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const PresetModal = ({ onSelect, onClose }) => {
  const [selected, setSelected] = useState(null);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><FolderOpen className="w-5 h-5 text-sky-500" />추천 가이드 불러오기</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="mb-6 p-4 bg-sky-50 rounded-xl"><p className="text-sm text-sky-700">💡 <strong>사용법:</strong> 팩을 선택하면 오늘 기준으로 할 일들이 자동 추가됩니다!</p></div>
        <div className="space-y-3">
          {Object.entries(PRESETS).map(([name, preset]) => {
            const Icon = preset.icon;
            return (
              <div key={name} onClick={() => setSelected(selected === name ? null : name)} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${selected === name ? 'border-sky-400 bg-sky-50' : 'border-gray-100 hover:border-gray-200'}`}>
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-r ${preset.color} flex items-center justify-center`}><Icon className="w-5 h-5 text-white" /></div>
                  <div><h4 className="font-bold text-gray-800">{name} 팩</h4><p className="text-xs text-gray-500">{preset.items.length}개 항목</p></div>
                </div>
                <p className="text-sm text-gray-600">{preset.desc}</p>
                {selected === name && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500 mb-2">포함된 항목:</p>
                    <ul className="space-y-1">{preset.items.slice(0, 4).map((item, i) => <li key={i} className="text-sm text-gray-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-sky-400" />{item.text}</li>)}{preset.items.length > 4 && <li className="text-sm text-gray-400">...외 {preset.items.length - 4}개</li>}</ul>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
        <button onClick={() => { if (selected) { onSelect(selected); onClose(); }}} disabled={!selected} className={`w-full mt-6 py-4 font-bold rounded-xl transition-all ${selected ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-white shadow-lg hover:shadow-xl hover:scale-[1.02]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>{selected ? `${selected} 팩 추가하기` : '팩을 선택해주세요'}</button>
      </motion.div>
    </motion.div>
  );
};

const HelpModal = ({ onClose }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
    <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><HelpCircle className="w-5 h-5 text-sky-500" />사용 가이드</h3>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button>
      </div>
      <div className="space-y-6">
        <div><h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center text-sm">1</span>기본 사용법</h4><ul className="space-y-2 text-sm text-gray-600 ml-8"><li>• 캘린더에서 <strong>날짜를 클릭</strong>해서 선택</li><li>• 할 일을 클릭하면 <strong>상세 페이지</strong>로 이동</li><li>• <strong>관리자 로그인</strong> 후 수정/추가 가능</li></ul></div>
        <div><h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center text-sm">2</span>관리자 모드</h4><ul className="space-y-2 text-sm text-gray-600 ml-8"><li>• 하단의 <strong>🔓 자물쇠 버튼</strong> 클릭</li><li>• 비밀번호 입력 후 로그인</li><li>• 할 일 추가/수정/삭제 가능</li></ul></div>
        <div><h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center text-sm">3</span>🎉 보너스!</h4><p className="text-sm text-gray-600 ml-8">하루의 모든 할 일을 완료하면 <strong>폭죽이 터져요!</strong></p></div>
      </div>
      <button onClick={onClose} className="w-full mt-6 py-4 bg-gradient-to-r from-sky-500 to-cyan-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all">알겠어요!</button>
    </motion.div>
  </motion.div>
);

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDDayModal, setShowDDayModal] = useState(false);
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [detailTodo, setDetailTodo] = useState(null);
  const [newTodoText, setNewTodoText] = useState('');
  const [newTodoMemo, setNewTodoMemo] = useState('');
  const [newTodoLink, setNewTodoLink] = useState('');
  const [selectedTag, setSelectedTag] = useState('일상');
  const [toasts, setToasts] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [prevProgress, setPrevProgress] = useState({});
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [dDay, setDDay] = useState({ title: '수강신청', date: formatDate(addDays(new Date(), 7)) });

  // Firebase에서 데이터 로드
  useEffect(() => {
    const loadData = async () => {
      try {
        // todos 로드
        const todosSnapshot = await getDocs(collection(db, 'todos'));
        const todosData = todosSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTodos(todosData);
        
        // dDay 설정 로드
        const settingsDoc = await getDoc(doc(db, 'settings', 'dday'));
        if (settingsDoc.exists()) {
          setDDay(settingsDoc.data());
        }
      } catch (error) {
        console.error('데이터 로드 실패:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => { const h = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight }); h(); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h); }, []);

  const dDayCount = useMemo(() => { const t = new Date(); t.setHours(0,0,0,0); const d = new Date(dDay.date); d.setHours(0,0,0,0); return Math.ceil((d - t) / 86400000); }, [dDay.date]);
  const progress = useMemo(() => { if (!todos.length) return { percent: 0, completed: 0, total: 0 }; const c = todos.filter(t => t.completed).length; return { percent: Math.round((c / todos.length) * 100), completed: c, total: todos.length }; }, [todos]);
  const selectedDateStr = formatDate(selectedDate);
  const todosForSelectedDate = useMemo(() => todos.filter(t => t.date === selectedDateStr), [todos, selectedDateStr]);
  const datesWithTodos = useMemo(() => new Set(todos.map(t => t.date)), [todos]);
  const calendarDays = useMemo(() => {
    const y = currentMonth.getFullYear(), m = currentMonth.getMonth();
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0);
    const start = new Date(first); start.setDate(start.getDate() - first.getDay());
    const end = new Date(last); end.setDate(end.getDate() + (6 - last.getDay()));
    const days = []; let cur = new Date(start);
    while (cur <= end) { days.push(new Date(cur)); cur.setDate(cur.getDate() + 1); }
    return days;
  }, [currentMonth]);

  const showToast = useCallback((msg, type = 'success') => { const id = Date.now(); setToasts(p => [...p, { id, message: msg, type }]); }, []);
  const removeToast = useCallback((id) => setToasts(p => p.filter(t => t.id !== id)), []);
  
  const checkDayCompletion = useCallback((dateStr) => {
    const dayTodos = todos.filter(t => t.date === dateStr);
    if (!dayTodos.length) return;
    const allDone = dayTodos.every(t => t.completed);
    if (allDone && !prevProgress[dateStr]) { setShowConfetti(true); showToast('🎉 오늘 할 일을 모두 완료했어요!'); setTimeout(() => setShowConfetti(false), 4000); }
    setPrevProgress(p => ({ ...p, [dateStr]: allDone }));
  }, [todos, prevProgress, showToast]);

  // D-Day 저장 (Firebase)
  const saveDDay = useCallback(async (newDDay) => {
    try {
      await setDoc(doc(db, 'settings', 'dday'), newDDay);
      setDDay(newDDay);
      showToast('D-Day가 저장되었습니다!');
    } catch (error) {
      showToast('저장 실패', 'error');
    }
  }, [showToast]);

  // 프리셋 로드 (Firebase)
  const loadPreset = useCallback(async (name) => {
    const preset = PRESETS[name]; if (!preset) return;
    const today = new Date();
    try {
      for (const item of preset.items) {
        await addDoc(collection(db, 'todos'), {
          date: formatDate(addDays(today, item.dayOffset)),
          text: item.text,
          tag: item.tag,
          memo: item.memo || '',
          link: item.link || '',
          completed: false,
          createdAt: new Date().toISOString()
        });
      }
      // 새로고침
      const todosSnapshot = await getDocs(collection(db, 'todos'));
      const todosData = todosSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTodos(todosData);
      showToast(`${name} 팩이 추가되었습니다! (${preset.items.length}개)`);
    } catch (error) {
      showToast('추가 실패', 'error');
    }
  }, [showToast]);

  // 할 일 토글 (Firebase)
  const toggleTodo = useCallback(async (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    try {
      await updateDoc(doc(db, 'todos', id), { completed: !todo.completed });
      setTodos(p => p.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
      setTimeout(() => checkDayCompletion(todo.date), 100);
    } catch (error) {
      showToast('업데이트 실패', 'error');
    }
  }, [todos, checkDayCompletion, showToast]);

  // 할 일 삭제 (Firebase)
  const deleteTodo = useCallback(async (id) => {
    try {
      await deleteDoc(doc(db, 'todos', id));
      setTodos(p => p.filter(t => t.id !== id));
      showToast('할 일이 삭제되었습니다', 'info');
    } catch (error) {
      showToast('삭제 실패', 'error');
    }
  }, [showToast]);

  // 할 일 수정 (Firebase)
  const updateTodo = useCallback(async (id, updates) => {
    try {
      await updateDoc(doc(db, 'todos', id), updates);
      setTodos(p => p.map(t => t.id === id ? { ...t, ...updates } : t));
      showToast('수정되었습니다!');
    } catch (error) {
      showToast('수정 실패', 'error');
    }
  }, [showToast]);

  // 할 일 추가 (Firebase)
  const addTodo = useCallback(async () => {
    if (!newTodoText.trim()) { showToast('할 일을 입력해주세요', 'info'); return; }
    try {
      const docRef = await addDoc(collection(db, 'todos'), {
        date: selectedDateStr,
        text: newTodoText.trim(),
        tag: selectedTag,
        memo: newTodoMemo.trim(),
        link: newTodoLink.trim(),
        completed: false,
        createdAt: new Date().toISOString()
      });
      setTodos(p => [...p, { id: docRef.id, date: selectedDateStr, text: newTodoText.trim(), tag: selectedTag, memo: newTodoMemo.trim(), link: newTodoLink.trim(), completed: false }]);
      setNewTodoText(''); setNewTodoMemo(''); setNewTodoLink(''); setShowAddModal(false);
      showToast('할 일이 추가되었습니다!');
    } catch (error) {
      showToast('추가 실패', 'error');
    }
  }, [newTodoText, newTodoMemo, newTodoLink, selectedTag, selectedDateStr, showToast]);

  const handleReorder = useCallback((newOrder) => setTodos(p => [...p.filter(t => t.date !== selectedDateStr), ...newOrder]), [selectedDateStr]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-cyan-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-cyan-50/30">
      {showConfetti && <Confetti width={windowSize.width} height={windowSize.height} recycle={false} numberOfPieces={200} colors={['#0EA5E9', '#22D3EE', '#A5F3FC', '#06B6D4', '#FFD700', '#FF6B6B']} />}
      <div className="fixed top-4 right-4 z-[100] space-y-2"><AnimatePresence>{toasts.map(t => <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />)}</AnimatePresence></div>
      <div className="fixed inset-0 overflow-hidden pointer-events-none"><div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-sky-100/40 to-cyan-100/40 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3" /><div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-blue-100/30 to-indigo-100/30 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" /></div>

      <div className="relative max-w-6xl mx-auto px-4 py-6 sm:py-10">
        <header className="mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-3 py-1 bg-gradient-to-r from-sky-500 to-cyan-400 text-white text-xs font-bold rounded-full uppercase tracking-wider shadow-lg shadow-sky-200/50">Life Tutorial</span>
                <button onClick={() => setShowHelpModal(true)} className="p-1.5 text-gray-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg"><HelpCircle className="w-5 h-5" /></button>
                {isAdmin && <span className="px-2 py-1 bg-emerald-100 text-emerald-600 text-xs font-medium rounded-full">관리자</span>}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">나의 <span className="bg-gradient-to-r from-sky-500 to-cyan-400 bg-clip-text text-transparent">스마트 플래너</span></h1>
            </div>
            <button onClick={() => isAdmin ? setShowDDayModal(true) : null} className="flex items-center gap-3 px-5 py-3 bg-gradient-to-r from-sky-500 to-cyan-400 rounded-2xl shadow-lg shadow-sky-200/50 hover:scale-105 transition-transform group">
              <Clock className="w-5 h-5 text-white" />
              <div className="text-white text-left">
                <p className="text-xs opacity-80 flex items-center gap-1">{dDay.title}{isAdmin && <Settings className="w-3 h-3 opacity-0 group-hover:opacity-100" />}</p>
                <p className="font-bold text-lg tracking-wide">{dDayCount === 0 ? 'D-Day!' : dDayCount > 0 ? `D-${String(dDayCount).padStart(2, '0')}` : `D+${String(Math.abs(dDayCount)).padStart(2, '0')}`}</p>
              </div>
            </button>
          </div>

          {/* 관리자 모드일 때만 프리셋 버튼 표시 */}
          {isAdmin && (
            <div className="bg-white rounded-2xl p-4 shadow-lg shadow-gray-100/50 border border-gray-100 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2"><FolderOpen className="w-5 h-5 text-sky-500" /><h3 className="font-bold text-gray-800">추천 가이드 불러오기</h3></div>
                <span className="text-xs text-gray-400">클릭해서 체크리스트 추가!</span>
              </div>
              <button onClick={() => setShowPresetModal(true)} className="px-4 py-2 bg-gradient-to-r from-sky-500 to-cyan-400 text-white text-sm font-medium rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"><Plus className="w-4 h-4" />팩 선택하기</button>
            </div>
          )}

          <div className="bg-white rounded-2xl p-5 shadow-lg shadow-gray-100/50 border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3"><div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-sky-200/40"><Trophy className="w-5 h-5 text-white" /></div><div><h3 className="font-bold text-gray-800">전체 진행률</h3><p className="text-xs text-gray-400">{progress.completed}/{progress.total} 완료</p></div></div>
              <span className="text-2xl font-bold bg-gradient-to-r from-sky-500 to-cyan-400 bg-clip-text text-transparent">{progress.percent}%</span>
            </div>
            <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden"><motion.div className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-400 rounded-full" initial={{ width: 0 }} animate={{ width: `${progress.percent}%` }} transition={{ duration: 0.5 }} /></div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white rounded-3xl p-6 shadow-lg shadow-gray-100/50 border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Calendar className="w-5 h-5 text-sky-500" />{currentMonth.getFullYear()}년 {currentMonth.getMonth() + 1}월</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => { setCurrentMonth(new Date()); setSelectedDate(new Date()); }} className="px-3 py-1.5 text-sm font-medium text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-lg">Today</button>
                <button onClick={() => setCurrentMonth(p => { const n = new Date(p); n.setMonth(n.getMonth() - 1); return n; })} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5 text-gray-600" /></button>
                <button onClick={() => setCurrentMonth(p => { const n = new Date(p); n.setMonth(n.getMonth() + 1); return n; })} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronRight className="w-5 h-5 text-gray-600" /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 mb-2">{['일', '월', '화', '수', '목', '금', '토'].map((d, i) => <div key={d} className={`text-center text-sm font-medium py-2 ${i === 0 ? 'text-rose-400' : i === 6 ? 'text-sky-400' : 'text-gray-400'}`}>{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                const ds = formatDate(day), hasTodos = datesWithTodos.has(ds), isSelected = isSameDay(day, selectedDate), isCurrentMonth = day.getMonth() === currentMonth.getMonth(), isTodayDate = isToday(day), dow = day.getDay(), isDDay = ds === dDay.date;
                return (
                  <button key={idx} onClick={() => setSelectedDate(new Date(day))} className={`relative aspect-square flex flex-col items-center justify-center rounded-xl transition-all duration-200 ${isSelected ? 'bg-gradient-to-br from-sky-500 to-cyan-400 text-white shadow-lg shadow-sky-200/50 scale-105' : isDDay ? 'bg-rose-100 text-rose-600 font-bold ring-2 ring-rose-300' : isTodayDate ? 'bg-sky-50 text-sky-600 font-bold ring-2 ring-sky-200' : isCurrentMonth ? `hover:bg-gray-50 ${dow === 0 ? 'text-rose-400' : dow === 6 ? 'text-sky-400' : 'text-gray-700'}` : 'text-gray-300'}`}>
                    <span className="text-sm sm:text-base">{day.getDate()}</span>
                    {hasTodos && <div className="absolute bottom-1.5"><span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white/70' : 'bg-cyan-400'}`} /></div>}
                    {isDDay && !isSelected && <span className="absolute -top-1 -right-1 text-[10px]">🎯</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100"><p className="text-xs text-gray-400 mb-2">카테고리</p><div className="flex flex-wrap gap-2">{Object.entries(TAGS).map(([n, c]) => <span key={n} className={`px-3 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>{c.emoji} {n}</span>)}</div></div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-lg shadow-gray-100/50 border border-gray-100">
            <div className="flex items-center justify-between mb-5">
              <div><p className="text-xs text-gray-400 mb-1">선택된 날짜</p><h3 className="text-lg font-bold text-gray-800">{selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 ({WEEKDAYS[selectedDate.getDay()]})</h3></div>
              {isAdmin && <button onClick={() => setShowAddModal(true)} className="w-10 h-10 bg-gradient-to-br from-sky-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-sky-200/50 hover:scale-105 transition-transform"><Plus className="w-5 h-5 text-white" /></button>}
            </div>
            <div className="max-h-[400px] overflow-y-auto pr-1" style={{ scrollbarWidth: 'none' }}>
              {!todosForSelectedDate.length ? (
                <div className="text-center py-12"><div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4"><Sparkles className="w-8 h-8 text-gray-300" /></div><p className="text-gray-400 text-sm">이 날의 할 일이 없어요</p>{isAdmin && <p className="text-gray-300 text-xs mt-1">+ 버튼을 눌러 추가해보세요</p>}</div>
              ) : (
                <Reorder.Group axis="y" values={todosForSelectedDate} onReorder={handleReorder}>{todosForSelectedDate.map(todo => <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} onOpenDetail={setDetailTodo} isAdmin={isAdmin} />)}</Reorder.Group>
              )}
            </div>
            {todosForSelectedDate.length > 0 && <div className="mt-4 pt-4 border-t border-gray-100"><div className="flex items-center justify-between text-sm"><span className="text-gray-400">완료</span><span className="font-medium text-gray-600">{todosForSelectedDate.filter(t => t.completed).length} / {todosForSelectedDate.length}</span></div></div>}
          </div>
        </div>

        {/* 관리자 로그인/로그아웃 버튼 */}
        <div className="mt-6 flex justify-center">
          {isAdmin ? (
            <button onClick={() => { setIsAdmin(false); showToast('로그아웃 되었습니다', 'info'); }} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors">
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">관리자 로그아웃</span>
            </button>
          ) : (
            <button onClick={() => setShowLoginModal(true)} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors">
              <Lock className="w-4 h-4" />
              <span className="text-sm font-medium">관리자 로그인</span>
            </button>
          )}
        </div>

        <footer className="mt-6 text-center"><p className="text-sm text-gray-400">🎯 계획적인 하루를 위한 스마트 플래너</p></footer>
      </div>

      <AnimatePresence>{detailTodo && <DetailPage todo={detailTodo} onClose={() => setDetailTodo(null)} onUpdate={updateTodo} onDelete={deleteTodo} isAdmin={isAdmin} />}</AnimatePresence>
      <AnimatePresence>{showLoginModal && <LoginModal onLogin={() => { setIsAdmin(true); showToast('관리자로 로그인했습니다!'); }} onClose={() => setShowLoginModal(false)} />}</AnimatePresence>
      <AnimatePresence>{showAddModal && isAdmin && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6"><h3 className="text-lg font-bold text-gray-800">새 할 일 추가</h3><button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button></div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-600 mb-2">날짜</label><div className="px-4 py-3 bg-gray-50 rounded-xl text-gray-600">{formatDateKorean(selectedDate)}</div></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-2">할 일</label><input type="text" value={newTodoText} onChange={e => setNewTodoText(e.target.value)} placeholder="할 일을 입력하세요" className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400" autoFocus onKeyPress={e => e.key === 'Enter' && addTodo()} /></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-2">메모 (선택)</label><textarea value={newTodoMemo} onChange={e => setNewTodoMemo(e.target.value)} placeholder="상세 설명이나 메모" rows={2} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400 resize-none" /></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-2">관련 링크 (선택)</label><input type="url" value={newTodoLink} onChange={e => setNewTodoLink(e.target.value)} placeholder="https://example.com" className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-sky-400" /></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-2">카테고리</label><div className="grid grid-cols-2 gap-2">{Object.entries(TAGS).map(([n, c]) => <button key={n} onClick={() => setSelectedTag(n)} className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${selectedTag === n ? `${c.bg} ${c.text} ring-2 ring-offset-2 ring-sky-300` : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>{c.emoji} {n}</button>)}</div></div>
              <button onClick={addTodo} className="w-full py-4 bg-gradient-to-r from-sky-500 to-cyan-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all">추가하기</button>
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
      <AnimatePresence>{showDDayModal && isAdmin && <DDayModal dDay={dDay} onSave={saveDDay} onClose={() => setShowDDayModal(false)} />}</AnimatePresence>
      <AnimatePresence>{showPresetModal && isAdmin && <PresetModal onSelect={loadPreset} onClose={() => setShowPresetModal(false)} />}</AnimatePresence>
      <AnimatePresence>{showHelpModal && <HelpModal onClose={() => setShowHelpModal(false)} />}</AnimatePresence>
    </div>
  );
}