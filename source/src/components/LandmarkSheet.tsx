import { useEffect, useMemo, useRef, useState } from "react";
import type { InvestigationQuestion, Landmark } from "../types";
import { assetUrl } from "../utils/assets";

type Props = {
  landmark: Landmark;
  closing: boolean;
  sheetRef: (element: HTMLDivElement | null) => void;
  onClose: () => void;
};

type MissionView = "overview" | "question" | "success" | "reward";

function shuffleOptions(options: string[], seed: string): string[] {
  let value = 0;
  for (const char of seed) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return [...options]
    .map((option, index) => {
      value = (value * 1664525 + 1013904223 + index) >>> 0;
      return { option, order: value };
    })
    .sort((a, b) => a.order - b.order)
    .map((item) => item.option);
}

export function LandmarkSheet({ landmark, closing, sheetRef, onClose }: Props) {
  const mission = landmark.mission;
  const url = landmark.exploreUrl ?? landmark.mapUrl;
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const [missionStarted, setMissionStarted] = useState(false);

  useEffect(() => {
    setMissionStarted(false);
  }, [landmark.id]);

  if (mission && missionStarted) {
    return <MissionExperience landmark={landmark} closing={closing} sheetRef={sheetRef} onClose={onClose} />;
  }

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    dragStart.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    setDragY(Math.max(0, event.clientY - dragStart.current));
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    const height = event.currentTarget.parentElement?.getBoundingClientRect().height ?? 400;
    const delta = Math.max(0, event.clientY - dragStart.current);
    dragStart.current = null;
    setDragY(0);
    if (delta > height * 0.22) onClose();
  }

  return (
    <section
      ref={sheetRef}
      className={`detail-sheet${closing ? " is-closing" : ""}`}
      style={{ transform: `translateX(-50%) translateY(${dragY}px)` }}
      aria-label={`${landmark.name}資訊`}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="sheet-drag-zone" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <span className="drag-handle" aria-hidden="true" />
      </div>
      <button className="close-button" type="button" onClick={onClose} aria-label="關閉資訊">×</button>
      <div className="sheet-ornament" aria-hidden="true">✦</div>
      <div className="sheet-scroll">
        <div className="sheet-heading">
          <div className="building-frame"><img src={landmark.icon} alt="" /></div>
          <div>
            <p className="eyebrow">TAICHUNG HERITAGE WALK</p>
            <h1>{landmark.name}</h1>
          </div>
        </div>
        <div className="detail-list">
          {landmark.address && <DetailRow icon="⌖" label="地址"><ExternalText text={landmark.address} href={landmark.mapUrl} /></DetailRow>}
          {landmark.year && <DetailRow icon="◎" label="年代">{landmark.year}</DetailRow>}
          {landmark.mapUrl && <DetailRow icon="↗" label="地圖"><ExternalText text={landmark.mapUrl} href={landmark.mapUrl} /></DetailRow>}
          <DetailRow icon="✦" label="說明">{landmark.description ?? "內容建置中"}</DetailRow>
        </div>
      </div>
      {mission ? (
        <button className="explore-link mission-card-start" type="button" onClick={() => setMissionStarted(true)}>
          調查任務
        </button>
      ) : url ? (
        <a className="explore-link" href={url} target="_blank" rel="noopener noreferrer" aria-label={`前往${landmark.name}實境探索`}>
          <img src={assetUrl("explore-button.png")} alt="實境探索" />
        </a>
      ) : (
        <button className="explore-link is-disabled" type="button" disabled aria-label="實境探索尚未開放">
          <span>實境探索尚未開放</span>
        </button>
      )}
    </section>
  );
}

function MissionExperience({ landmark, closing, sheetRef, onClose }: Props) {
  const mission = landmark.mission!;
  const [view, setView] = useState<MissionView>("overview");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [feedback, setFeedback] = useState<"wrong" | null>(null);
  const currentQuestion = mission.questions[currentIndex];

  useEffect(() => {
    setView("overview");
    setCurrentIndex(0);
    setCompleted(0);
    setSelectedAnswer("");
    setFeedback(null);
  }, [landmark.id]);

  const shuffledOptions = useMemo(() => {
    const list: Record<string, string[]> = {};
    for (const question of mission.questions) list[question.id] = shuffleOptions(question.options, question.id);
    return list;
  }, [mission.questions]);

  function openQuestion(index: number) {
    if (index > completed) return;
    setCurrentIndex(index);
    setSelectedAnswer("");
    setFeedback(null);
    setView("question");
  }

  function selectAnswer(question: InvestigationQuestion, answer: string) {
    if (question.mode === "tiles") {
      setSelectedAnswer((current) => current + answer);
    } else {
      setSelectedAnswer(answer);
    }
    setFeedback(null);
  }

  function submitAnswer() {
    if (!currentQuestion || !selectedAnswer) return;
    if (selectedAnswer === currentQuestion.answer) {
      setFeedback(null);
      setView("success");
      return;
    }
    setFeedback("wrong");
  }

  function clearTiles() {
    setSelectedAnswer("");
    setFeedback(null);
  }

  function advanceFromSuccess() {
    const nextCompleted = Math.max(completed, currentIndex + 1);
    setCompleted(nextCompleted);
    setSelectedAnswer("");
    setFeedback(null);
    if (nextCompleted >= mission.questions.length) {
      setView("reward");
      return;
    }
    setCurrentIndex(nextCompleted);
    setView("question");
  }

  return (
    <section
      ref={sheetRef}
      className={`mission-shell${closing ? " is-closing" : ""}`}
      aria-label="景點調查任務"
      onClick={(event) => event.stopPropagation()}
    >
      {view === "overview" && (
        <MissionOverview
          title={mission.title}
          subtitle={mission.subtitle}
          rewardTitle={mission.rewardTitle}
          items={mission.questions}
          completed={completed}
          onBack={onClose}
          onStart={() => openQuestion(completed)}
          onOpenQuestion={openQuestion}
        />
      )}
      {view === "question" && currentQuestion && (
        <MissionQuestion
          question={currentQuestion}
          options={shuffledOptions[currentQuestion.id] ?? currentQuestion.options}
          index={currentIndex}
          total={mission.questions.length}
          selectedAnswer={selectedAnswer}
          feedback={feedback}
          onBack={onClose}
          onSelect={selectAnswer}
          onSubmit={submitAnswer}
          onClearTiles={clearTiles}
        />
      )}
      {view === "success" && currentQuestion && (
        <MissionSuccess
          question={currentQuestion}
          index={currentIndex}
          total={mission.questions.length}
          onBack={onClose}
          onNext={advanceFromSuccess}
        />
      )}
      {view === "reward" && (
        <MissionReward
          title={mission.rewardTitle}
          image={mission.rewardImage}
          text={mission.rewardText}
          onBack={onClose}
        />
      )}
    </section>
  );
}

function MissionOverview({
  title,
  subtitle,
  rewardTitle,
  items,
  completed,
  onBack,
  onStart,
  onOpenQuestion
}: {
  title: string;
  subtitle: string;
  rewardTitle: string;
  items: InvestigationQuestion[];
  completed: number;
  onBack: () => void;
  onStart: () => void;
  onOpenQuestion: (index: number) => void;
}) {
  return (
    <div className="mission-page mission-overview">
      <button className="mission-back" type="button" onClick={onBack}><span aria-hidden="true">←</span>返回</button>
      <header className="mission-hero">
        <h1>{title}</h1>
        <span className="mission-divider" aria-hidden="true" />
        <p>{subtitle}</p>
      </header>
      <div className="mission-list">
        {items.map((item, index) => {
          const isUnlocked = index <= completed;
          const isDone = index < completed;
          return (
            <button
              key={item.id}
              className={`mission-task${isDone ? " is-done" : ""}${isUnlocked ? " is-unlocked" : " is-locked"}`}
              type="button"
              onClick={() => onOpenQuestion(index)}
              disabled={!isUnlocked}
            >
              <span className="task-badge">Q{index + 1}.</span>
              <span>{item.title}</span>
              <span className="task-state">{isDone ? "✓" : isUnlocked ? "›" : "🔒"}</span>
            </button>
          );
        })}
      </div>
      <div className="mission-reward"><span>寶箱</span>{rewardTitle}</div>
      <button className="mission-primary" type="button" onClick={onStart}>{completed > 0 ? "繼續調查" : "開始調查"}</button>
    </div>
  );
}

function MissionQuestion({
  question,
  options,
  index,
  total,
  selectedAnswer,
  feedback,
  onBack,
  onSelect,
  onSubmit,
  onClearTiles
}: {
  question: InvestigationQuestion;
  options: string[];
  index: number;
  total: number;
  selectedAnswer: string;
  feedback: "wrong" | null;
  onBack: () => void;
  onSelect: (question: InvestigationQuestion, answer: string) => void;
  onSubmit: () => void;
  onClearTiles: () => void;
}) {
  const isTiles = question.mode === "tiles";

  return (
    <div className="mission-page question-page">
      <button className="mission-back" type="button" onClick={onBack}><span aria-hidden="true">←</span>返回</button>
      <p className="question-progress">Q{index + 1} / {total}</p>
      <h1>{question.title}</h1>
      <div className="question-image-frame"><img src={question.image} alt={question.title} /></div>
      <p className="question-prompt">{question.prompt}</p>
      {isTiles && <div className={`tile-answer${feedback ? " is-wrong" : ""}`}>{selectedAnswer || "點選下方文字組成答案"}</div>}
      <div className={`${isTiles ? "tile-grid" : "answer-list"} q-${question.id}`}>
        {options.map((option, optionIndex) => (
          <button
            key={option}
            className={`answer-option${selectedAnswer === option ? " is-selected" : ""}`}
            type="button"
            onClick={() => onSelect(question, option)}
          >
            {!isTiles && <span className="answer-letter" aria-hidden="true">{String.fromCharCode(65 + optionIndex)}</span>}
            <span>{option}</span>
          </button>
        ))}
      </div>
      {feedback === "wrong" && <p className="answer-feedback is-wrong">答案還不對，再觀察一次線索。</p>}
      <div className="question-actions">
        {isTiles && <button className="mission-secondary" type="button" onClick={onClearTiles}>清除</button>}
        {selectedAnswer && <button className="mission-primary" type="button" onClick={onSubmit}>送出答案</button>}
      </div>
    </div>
  );
}

function MissionSuccess({
  question,
  index,
  total,
  onBack,
  onNext
}: {
  question: InvestigationQuestion;
  index: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mission-page success-page">
      <button className="mission-back" type="button" onClick={onBack}><span aria-hidden="true">←</span>返回</button>
      <h1>通關成功</h1>
      <div className="success-question-label">{question.title}</div>
      <div className="question-image-frame"><img src={question.image} alt={question.title} /></div>
      <section className="success-card">
        <p>{question.prompt}</p>
        <div className="correct-answer"><span>✓</span>正確答案：{question.answer}</div>
      </section>
      <button className="mission-primary" type="button" onClick={onNext}>{index + 1 === total ? "查看情報" : "下一關"}</button>
    </div>
  );
}

function MissionReward({ title, image, text, onBack }: { title: string; image: string; text: string; onBack: () => void }) {
  return (
    <div className="mission-page reward-page">
      <h1>{title}</h1>
      <div className="reward-image-frame"><img src={image} alt="日本龍銀" /></div>
      <section className="reward-card">
        <h2>情報說明</h2>
        <p>{text}</p>
      </section>
      <button className="mission-primary" type="button" onClick={onBack}>情報獲取</button>
    </div>
  );
}

function DetailRow({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return <div className="detail-row"><span className="detail-icon" aria-hidden="true">{icon}</span><div><span className="detail-label">{label}</span><div className="detail-value">{children}</div></div></div>;
}

function ExternalText({ text, href }: { text: string; href?: string }) {
  return href ? <a href={href} target="_blank" rel="noopener noreferrer">{text}</a> : <>{text}</>;
}
