// DOM 요소
const originalScriptTextarea = document.getElementById('originalScript');
const charCountSpan = document.getElementById('charCount');
const generateBtn = document.getElementById('generateBtn');
const btnText = generateBtn.querySelector('.btn-text');
const loadingSpinner = generateBtn.querySelector('.loading-spinner');
const resultSection = document.getElementById('resultSection');
const newTopicDiv = document.getElementById('newTopic');
const newScriptTextarea = document.getElementById('newScript');
const historyList = document.getElementById('historyList');
const detailModal = document.getElementById('detailModal');
const closeModalBtn = document.getElementById('closeModal');
const modalOriginalScript = document.getElementById('modalOriginalScript');
const modalTopic = document.getElementById('modalTopic');
const modalNewScript = document.getElementById('modalNewScript');

// 로컬 스토리지 키
const STORAGE_KEY = 'youtube_script_history';

// OpenAI API 키 (실제 사용 시 환경변수나 백엔드에서 관리해야 함)
const OPENAI_API_KEY = 'YOUR_OPENAI_API_KEY'; // 여기에 실제 API 키를 입력하세요

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    updateCharCount();
});

// 글자 수 카운트 업데이트
originalScriptTextarea.addEventListener('input', updateCharCount);

function updateCharCount() {
    const count = originalScriptTextarea.value.length;
    charCountSpan.textContent = count;
    
    // 200자 미만이면 빨간색으로 표시
    if (count < 200 && count > 0) {
        charCountSpan.style.color = '#ef4444';
    } else {
        charCountSpan.style.color = '#666';
    }
}

// 생성 버튼 클릭
generateBtn.addEventListener('click', handleGenerate);

async function handleGenerate() {
    const originalScript = originalScriptTextarea.value.trim();
    
    // 유효성 검사
    if (!originalScript) {
        alert('대본을 입력해주세요.');
        return;
    }
    
    if (originalScript.length < 200) {
        alert('대본이 너무 짧아요. 최소 200자 이상 입력해 주세요.');
        return;
    }
    
    // 로딩 상태로 변경
    setLoading(true);
    
    try {
        // API 호출
        const result = await generateNewScriptWithAPI(originalScript);
        
        // 결과 표시
        displayResult(result.topic, result.script);
        
        // 저장
        saveToHistory({
            originalScript,
            topic: result.topic,
            newScript: result.script,
            timestamp: new Date().toISOString()
        });
        
        // 히스토리 새로고침
        loadHistory();
        
    } catch (error) {
        console.error('생성 중 오류 발생:', error);
        alert('대본 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        setLoading(false);
    }
}

// 로딩 상태 설정
function setLoading(isLoading) {
    if (isLoading) {
        btnText.style.display = 'none';
        loadingSpinner.style.display = 'inline-block';
        generateBtn.disabled = true;
    } else {
        btnText.style.display = 'inline-block';
        loadingSpinner.style.display = 'none';
        generateBtn.disabled = false;
    }
}

// OpenAI API 호출 (실제 API 사용)
async function generateNewScriptWithAPI(originalScript) {
    // API 키가 설정되지 않은 경우 더미 데이터 반환
    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'YOUR_OPENAI_API_KEY') {
        console.warn('OpenAI API 키가 설정되지 않았습니다. 더미 데이터를 반환합니다.');
        return generateDummyData(originalScript);
    }
    
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: '당신은 유튜브 콘텐츠 전문가입니다. 기존 대본을 분석하여 새로운 주제를 추천하고, 그 주제에 맞는 새로운 대본을 작성해주세요.'
                    },
                    {
                        role: 'user',
                        content: `다음 유튜브 대본을 분석하여:\n1. 새로운 관련 주제를 하나 추천해주세요 (제목만)\n2. 그 주제로 새로운 유튜브 대본을 작성해주세요\n\n원본 대본:\n${originalScript}\n\n응답 형식:\n[주제]\n새로운 주제 제목\n\n[대본]\n새로운 대본 내용`
                    }
                ],
                temperature: 0.8,
                max_tokens: 2000
            })
        });
        
        if (!response.ok) {
            throw new Error('API 요청 실패');
        }
        
        const data = await response.json();
        const content = data.choices[0].message.content;
        
        // 응답 파싱
        const topicMatch = content.match(/\[주제\]\s*(.*?)\s*\[대본\]/s);
        const scriptMatch = content.match(/\[대본\]\s*(.*)/s);
        
        return {
            topic: topicMatch ? topicMatch[1].trim() : '새로운 주제',
            script: scriptMatch ? scriptMatch[1].trim() : content
        };
        
    } catch (error) {
        console.error('API 호출 오류:', error);
        // API 오류 시 더미 데이터 반환
        return generateDummyData(originalScript);
    }
}

// 더미 데이터 생성 (테스트용)
function generateDummyData(originalScript) {
    // 시뮬레이션을 위한 대기 시간
    return new Promise((resolve) => {
        setTimeout(() => {
            const dummyTopics = [
                '야근 없는 삶을 위한 직장정리 브이로그',
                '다이어트 실패 브이로그를 반전시키는 방법',
                '일상 브이로그를 영화처럼 찍는 법',
                '미니멀라이프 시작하기 - 첫 걸음',
                '나만의 모닝루틴 만들기 챌린지'
            ];
            
            const randomTopic = dummyTopics[Math.floor(Math.random() * dummyTopics.length)];
            
            const dummyScript = `안녕하세요! 오늘은 "${randomTopic}"에 대해 이야기해볼게요.

먼저 이 주제를 시작하게 된 계기는요, 여러분들의 많은 요청이 있었기 때문이에요. 실제로 많은 분들이 이런 고민을 하고 계시더라고요.

첫 번째로 알려드릴 팁은 작은 것부터 시작하는 거예요. 많은 분들이 처음부터 너무 큰 변화를 시도하다가 포기하시는 경우가 많아요. 하지만 작은 습관 하나만 바꿔도 큰 차이를 만들 수 있어요.

두 번째는 기록을 남기는 거예요. 매일 작은 변화라도 기록해두면, 나중에 돌아봤을 때 정말 뿌듯하더라고요. 저는 간단하게 사진이나 메모로 남기고 있어요.

세 번째는 너무 완벽하려고 하지 않는 거예요. 실수해도 괜찮고, 하루 쉬어도 괜찮아요. 중요한 건 다시 시작하는 거죠.

여러분도 오늘부터 작은 변화 하나씩 시작해보시는 건 어떨까요? 댓글로 여러분의 경험도 공유해주세요!

그럼 오늘 영상은 여기까지고요, 다음에 더 좋은 내용으로 찾아올게요. 구독과 좋아요 부탁드려요!`;
            
            resolve({
                topic: randomTopic,
                script: dummyScript
            });
        }, 2000); // 2초 대기
    });
}

// 결과 표시
function displayResult(topic, script) {
    newTopicDiv.textContent = topic;
    newScriptTextarea.value = script;
    resultSection.style.display = 'block';
    
    // 결과 영역으로 스크롤
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// 로컬 스토리지에 저장
function saveToHistory(data) {
    let history = getHistory();
    history.unshift(data); // 최신 항목을 앞에 추가
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

// 히스토리 가져오기
function getHistory() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// 히스토리 로드 및 표시
function loadHistory() {
    const history = getHistory();
    
    if (history.length === 0) {
        historyList.innerHTML = '<p class="empty-message">아직 생성된 대본이 없습니다.</p>';
        return;
    }
    
    historyList.innerHTML = '';
    
    history.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const date = new Date(item.timestamp);
        const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
        
        historyItem.innerHTML = `
            <div class="history-item-content">
                <div class="history-item-date">${formattedDate}</div>
                <div class="history-item-topic">${item.topic}</div>
            </div>
            <button class="delete-btn" onclick="deleteHistory(${index})">삭제</button>
        `;
        
        // 클릭 시 상세보기 (삭제 버튼 제외)
        historyItem.querySelector('.history-item-content').addEventListener('click', () => {
            showDetail(item);
        });
        
        historyList.appendChild(historyItem);
    });
}

// 상세보기 모달 표시
function showDetail(item) {
    modalOriginalScript.textContent = item.originalScript;
    modalTopic.textContent = item.topic;
    modalNewScript.textContent = item.newScript;
    detailModal.style.display = 'flex';
}

// 모달 닫기
closeModalBtn.addEventListener('click', () => {
    detailModal.style.display = 'none';
});

// 모달 배경 클릭 시 닫기
detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) {
        detailModal.style.display = 'none';
    }
});

// 히스토리 삭제
function deleteHistory(index) {
    if (confirm('이 대본을 삭제하시겠습니까?')) {
        let history = getHistory();
        history.splice(index, 1);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        loadHistory();
    }
}
