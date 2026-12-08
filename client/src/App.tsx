import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  AchievementResult,
  AnswerSummaryItem,
  CharacterDefinition,
  ExpressionId,
  OptionId,
  PlayerProfile,
  QuizSession,
} from '../../shared/types';
import { TopBar } from './components/TopBar';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { IdCardScreen } from './screens/IdCardScreen';
import { GameHubScreen } from './screens/GameHubScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { LoadingScreen } from './screens/LoadingScreen';
import { QuestionScreen } from './screens/QuestionScreen';
import { ReactionScreen } from './screens/ReactionScreen';
import { ResultScreen } from './screens/ResultScreen';
import { Escape515Game } from './screens/games/Escape515Game';
import { RevisionWhackGame } from './screens/games/RevisionWhackGame';
import { LogoScalerGame } from './screens/games/LogoScalerGame';
import { SeenOrReplyGame } from './screens/games/SeenOrReplyGame';
import { SingaraCatcherGame } from './screens/games/SingaraCatcherGame';
import { CtrlSPanicGame } from './screens/games/CtrlSPanicGame';
import { PixelEyeGame } from './screens/games/PixelEyeGame';
import { PsdMemoryGame } from './screens/games/PsdMemoryGame';
import {
  CHARACTERS,
  pickRandomCharacter,
  preloadCharacterAssets,
  rollAgencyMiracle,
} from './data/characters';
import {
  requestAchievement,
  requestNewSession,
} from './services/api';
import {
  awardMiniGameXp,
  awardQuestionXp,
  awardSessionCompletionXp,
  claimSignupGrants,
  type MilestoneBadge,
  type XpAwardSummary,
} from './utils/progression';
import {
  loadMiniGameStats,
  loadPlayerProfile,
  recordMiniGamePlay,
  savePlayerProfile,
  type MiniGameId,
  type MiniGameStatsMap,
} from './utils/storage';
import { soundEngine } from './utils/sound';

type GamePhase =
  | 'welcome'
  | 'onboarding'
  | 'id_card'
  | 'hub'
  | 'profile'
  | 'loading'
  | 'question'
  | 'reaction'
  | 'result'
  | 'game_escape'
  | 'game_whack'
  | 'game_scaler'
  | 'game_chat'
  | 'game_catcher'
  | 'game_ctrls'
  | 'game_pixeleye'
  | 'game_memory';

export function App() {
  const [phase, setPhase] = useState<GamePhase>('welcome');
  const [returnPhase, setReturnPhase] = useState<GamePhase>('welcome');
  const [idCardReturnTo, setIdCardReturnTo] = useState<'hub' | 'profile'>('hub');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => soundEngine.isEnabled());
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() => soundEngine.isBgmEnabled());

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [miniGameStats, setMiniGameStats] = useState<MiniGameStatsMap>(() => loadMiniGameStats());

  const [session, setSession] = useState<QuizSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<OptionId | null>(null);
  const [isCurrentMiracleRight, setIsCurrentMiracleRight] = useState(false);
  const [miracleDialogueOverride, setMiracleDialogueOverride] = useState<string | undefined>(
    undefined
  );
  const [miracleExprOverride, setMiracleExprOverride] = useState<ExpressionId | undefined>(
    undefined
  );
  const [activeCharacter, setActiveCharacter] = useState<CharacterDefinition>(CHARACTERS[0]);
  const [answers, setAnswers] = useState<AnswerSummaryItem[]>([]);
  const [achievement, setAchievement] = useState<AchievementResult | null>(null);
  const [loadingSubtitle, setLoadingSubtitle] = useState<string | undefined>(undefined);

  const [lastXpAward, setLastXpAward] = useState<XpAwardSummary | null>(null);
  const [sessionXpEarned, setSessionXpEarned] = useState(0);
  const [sessionPointsDelta, setSessionPointsDelta] = useState(0);
  const [justClaimedSignupGrant, setJustClaimedSignupGrant] = useState(false);
  const [sessionUnlockedBadges, setSessionUnlockedBadges] = useState<MilestoneBadge[]>([]);

  const lastCharacterIdRef = useRef<string | null>(null);
  const prefetchedSessionRef = useRef<QuizSession | null>(null);
  const prefetchStartedRef = useRef<boolean>(false);

  // Preload all 48 character sprites + 20 comedy SFX MP3s and sync TopBar with live audio mixer
  useEffect(() => {
    preloadCharacterAssets();
    soundEngine.preloadAll();
    return soundEngine.subscribe((settings) => {
      setSoundEnabled(settings.soundEnabled);
      setBgmEnabled(settings.bgmEnabled);
    });
  }, []);

  // Keep browser document.title crisp across game screens for SEO & tab clarity
  useEffect(() => {
    const titleByPhase: Record<GamePhase, string> = {
      welcome: 'V&C.exe — Talent installed. Opportunity pending. | Banglish Agency Satire Arcade',
      onboarding: 'Agency Onboarding | V&C.exe',
      id_card: 'Official Agency ID Card | V&C.exe',
      hub: 'Agency Game Hub (9 Games) | V&C.exe',
      profile: 'Studio Profile & 100 Milestone Frames | V&C.exe',
      loading: 'Preparing Fresh Questions... | V&C.exe',
      question: session
        ? `Q${currentIndex + 1}/${session.questions.length} · Agency Quiz | V&C.exe`
        : 'Agency Quiz | V&C.exe',
      reaction: `${activeCharacter.satireName} Reacts | V&C.exe`,
      result: 'Front-Page Roast Edition | V&C.exe',
      game_escape: '5:15 PM Office Escape | V&C.exe',
      game_whack: 'Revision Whack-a-Saheb | V&C.exe',
      game_scaler: 'Make It Pop! Logo Scaler | V&C.exe',
      game_chat: 'Boss Chat: Seen or Reply? | V&C.exe',
      game_catcher: 'Singara & Cha Catcher | V&C.exe',
      game_ctrls: 'Ctrl+S Crash Survivor | V&C.exe',
      game_pixeleye: 'Pixel-Eye Alignment Test | V&C.exe',
      game_memory: 'Find Final_FINAL.psd | V&C.exe',
    };
    document.title = titleByPhase[phase];
  }, [phase, currentIndex, session, activeCharacter]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleToggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      soundEngine.setBgmEnabled(next);
      return next;
    });
  }, []);

  const handleSaveProfile = useCallback((updated: PlayerProfile) => {
    setPlayerProfile(updated);
    savePlayerProfile(updated);
    prefetchedSessionRef.current = null;
  }, []);

  const handleOpenProfile = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    if (phase === 'profile') {
      setPhase(returnPhase);
      return;
    }
    setReturnPhase(phase === 'loading' ? 'welcome' : phase);
    setPhase('profile');
  }, [phase, returnPhase]);

  const launchFreshSession = useCallback(
    async (profileOverride?: PlayerProfile) => {
      const activeProfile = profileOverride ?? playerProfile;
      soundEngine.stopAllSfx();
      soundEngine.playClick();
      soundEngine.startBgmIfAllowed();

      setLoadingSubtitle(undefined);
      setAchievement(null);
      setAnswers([]);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setIsCurrentMiracleRight(false);
      setMiracleDialogueOverride(undefined);
      setMiracleExprOverride(undefined);
      setLastXpAward(null);
      setSessionXpEarned(0);
      setSessionPointsDelta(0);
      setSessionUnlockedBadges([]);
      prefetchStartedRef.current = false;

      if (prefetchedSessionRef.current) {
        const ready = prefetchedSessionRef.current;
        prefetchedSessionRef.current = null;
        setSession(ready);
        soundEngine.playTransition();
        setPhase('question');
        return;
      }

      setPhase('loading');
      const newSession = await requestNewSession({
        playerName: activeProfile.name.trim() || undefined,
        playerDesignation: activeProfile.designation,
      });
      setSession(newSession);
      soundEngine.playTransition();
      setPhase('question');
    },
    [playerProfile]
  );

  const handleStartFromWelcome = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    soundEngine.startBgmIfAllowed();
    if (!playerProfile.onboarded) {
      soundEngine.playTransition();
      setPhase('onboarding');
      return;
    }
    soundEngine.playTransition();
    setPhase('hub');
  }, [playerProfile.onboarded]);

  const handleOpenHub = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    soundEngine.startBgmIfAllowed();
    setPhase('hub');
  }, []);

  const handleSelectGame = useCallback(
    (gameId: MiniGameId) => {
      soundEngine.stopAllSfx();
      soundEngine.playClick();
      soundEngine.startBgmIfAllowed();
      if (gameId === 'roast_quiz') {
        void launchFreshSession();
        return;
      }
      soundEngine.playTransition();
      if (gameId === 'escape_515') setPhase('game_escape');
      else if (gameId === 'revision_whack') setPhase('game_whack');
      else if (gameId === 'logo_scaler') setPhase('game_scaler');
      else if (gameId === 'seen_or_reply') setPhase('game_chat');
      else if (gameId === 'singara_catcher') setPhase('game_catcher');
      else if (gameId === 'ctrl_s_panic') setPhase('game_ctrls');
      else if (gameId === 'pixel_eye') setPhase('game_pixeleye');
      else if (gameId === 'psd_memory') setPhase('game_memory');
    },
    [launchFreshSession]
  );

  const handleCompleteMiniGame = useCallback(
    (gameId: MiniGameId, score: number, xpEarned: number, pointsDelta: number): XpAwardSummary => {
      const nextStats = recordMiniGamePlay(gameId, score);
      setMiniGameStats(nextStats);

      const summary = awardMiniGameXp(playerProfile.progress, xpEarned, pointsDelta);
      const updatedProfile: PlayerProfile = {
        ...playerProfile,
        progress: summary.updatedProgress,
      };
      setPlayerProfile(updatedProfile);
      savePlayerProfile(updatedProfile);
      return summary;
    },
    [playerProfile]
  );

  const handleOnboardingComplete = useCallback((completedProfile: PlayerProfile) => {
    const grantResult = claimSignupGrants(completedProfile.progress);
    const finalizedProfile: PlayerProfile = {
      ...completedProfile,
      progress: grantResult.updatedProgress,
    };
    setPlayerProfile(finalizedProfile);
    savePlayerProfile(finalizedProfile);
    prefetchedSessionRef.current = null;
    setJustClaimedSignupGrant(grantResult.granted);
    setIdCardReturnTo('hub');
    setPhase('id_card');
  }, []);

  // Mid-session smart background prefetch
  useEffect(() => {
    if (
      phase === 'question' &&
      session &&
      session.questions.length >= 5 &&
      currentIndex >= Math.floor(session.questions.length * 0.65) &&
      !prefetchStartedRef.current &&
      !prefetchedSessionRef.current
    ) {
      prefetchStartedRef.current = true;
      void requestNewSession({
        playerName: playerProfile.name.trim() || undefined,
        playerDesignation: playerProfile.designation,
      })
        .then((nextSession) => {
          prefetchedSessionRef.current = nextSession;
        })
        .catch(() => {});
    }
  }, [phase, session, currentIndex, playerProfile.name, playerProfile.designation]);

  const handleSelectOption = useCallback(
    (optionId: OptionId) => {
      if (!session || phase !== 'question') return;
      const question = session.questions[currentIndex];
      if (!question) return;

      const option = question.options.find((o) => o.id === optionId);
      if (!option) return;

      // Exact 0.0009% chance of any answer being declared "Right" by Agency Logic!
      const miracleRight = rollAgencyMiracle();
      const chosenChar = pickRandomCharacter(lastCharacterIdRef.current);
      lastCharacterIdRef.current = chosenChar.id;

      const xpSummary = awardQuestionXp(
        playerProfile.progress,
        miracleRight,
        optionId,
        question.corporateApprovedOptionId,
        question.id
      );
      const nextProfile: PlayerProfile = {
        ...playerProfile,
        progress: xpSummary.updatedProgress,
      };
      setPlayerProfile(nextProfile);
      savePlayerProfile(nextProfile);
      setLastXpAward(xpSummary);
      setSessionXpEarned((prev) => prev + xpSummary.xpEarned);
      setSessionPointsDelta((prev) => prev + xpSummary.pointsDelta);
      if (xpSummary.newlyUnlockedBadges.length > 0) {
        setSessionUnlockedBadges((prev) => [...prev, ...xpSummary.newlyUnlockedBadges]);
      }

      setSelectedOptionId(optionId);
      setIsCurrentMiracleRight(miracleRight);
      if (miracleRight) {
        setMiracleDialogueOverride(
          'অবিশ্বাস্য!! তোর উত্তর সত্যি সত্যি পাস হয়ে গেছে!! আজকে পুরো এজেন্সিতে ছুটি ঘোষণা করা উচিত!'
        );
        setMiracleExprOverride('celebrating_hype');
      } else {
        setMiracleDialogueOverride(undefined);
        setMiracleExprOverride(undefined);
      }

      setActiveCharacter(chosenChar);
      setAnswers((prev) => [
        ...prev,
        {
          questionId: question.id,
          category: question.category,
          selectedOptionId: optionId,
          corporateApprovedOptionId: question.corporateApprovedOptionId,
          isCorporateApproved: miracleRight,
          characterId: chosenChar.id,
        },
      ]);

      soundEngine.stopAllSfx();
      soundEngine.playOptionLock();
      if (miracleRight) {
        soundEngine.playCharacterPop();
        soundEngine.playAchievement();
      } else {
        if (xpSummary.outcomeType === 'close_match') {
          soundEngine.playClip('ding', 0.85, 10);
        } else {
          soundEngine.playCharacterPop();
        }
        soundEngine.playExpressionCue(option.reaction.expression);
      }

      setPhase('reaction');
    },
    [session, phase, currentIndex, playerProfile]
  );

  const handleNextQuestion = useCallback(async () => {
    if (!session) return;
    // Immediately cut off any lingering answer/reaction SFX before moving to the next question
    soundEngine.stopAllSfx();
    soundEngine.playClick();

    const nextIdx = currentIndex + 1;
    if (nextIdx < session.questions.length) {
      setCurrentIndex(nextIdx);
      setSelectedOptionId(null);
      setIsCurrentMiracleRight(false);
      setMiracleDialogueOverride(undefined);
      setMiracleExprOverride(undefined);
      soundEngine.playTransition();
      setPhase('question');
      return;
    }

    setLoadingSubtitle(
      playerProfile.name.trim()
        ? `বড় সাহেব ${playerProfile.name.trim()}-এর ফাইনাল রোস্ট রিপোর্ট লিখছে...`
        : 'বড় সাহেব তোর ফাইনাল এজেন্সি রোস্ট রিপোর্ট লিখছে...'
    );
    setPhase('loading');

    const approvedCount = answers.filter((a) => a.isCorporateApproved).length;
    const syncPercent =
      session.questions.length > 0
        ? Math.round((approvedCount / session.questions.length) * 100)
        : 0;

    const completionAward = awardSessionCompletionXp(playerProfile.progress, syncPercent);
    const updatedProfile: PlayerProfile = {
      ...playerProfile,
      progress: completionAward.updatedProgress,
    };
    setPlayerProfile(updatedProfile);
    savePlayerProfile(updatedProfile);
    setSessionXpEarned((prev) => prev + completionAward.xpEarned);
    if (completionAward.newlyUnlockedBadges.length > 0) {
      setSessionUnlockedBadges((prev) => [...prev, ...completionAward.newlyUnlockedBadges]);
    }

    const result = await requestAchievement({
      sessionId: session.sessionId,
      totalQuestions: session.questions.length,
      approvedCount,
      answers,
      playerName: updatedProfile.name.trim() || undefined,
      playerDesignation: updatedProfile.designation,
      playerCopingStyle: updatedProfile.copingStyle,
    });

    const celebratoryChar = pickRandomCharacter(lastCharacterIdRef.current);
    lastCharacterIdRef.current = celebratoryChar.id;
    setActiveCharacter(celebratoryChar);
    setAchievement(result);
    soundEngine.playAchievement();
    setPhase('result');
  }, [session, currentIndex, answers, playerProfile]);

  const handleReturnHome = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    setPhase('welcome');
  }, []);

  const currentQuestion = session?.questions[currentIndex] ?? null;

  return (
    <div
      className={`min-h-screen flex flex-col ${
        phase === 'welcome' ? 'bg-[#140E24]' : 'studio-grid-bg'
      }`}
    >
      {phase !== 'welcome' && (
        <TopBar
          phase={phase}
          currentQuestionNumber={session ? currentIndex + 1 : undefined}
          totalQuestions={session?.questions.length}
          soundEnabled={soundEnabled}
          bgmEnabled={bgmEnabled}
          playerProfile={playerProfile}
          onToggleSound={handleToggleSound}
          onToggleBgm={handleToggleBgm}
          onOpenProfile={handleOpenProfile}
          onOpenHub={handleOpenHub}
          onBrandClick={handleReturnHome}
        />
      )}

      <AnimatePresence mode="wait">
        {phase === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col w-full"
          >
            <WelcomeScreen
              playerProfile={playerProfile}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onOpenProfile={handleOpenProfile}
              onStart={handleStartFromWelcome}
              isLoading={false}
            />
          </motion.div>
        )}

        {phase === 'onboarding' && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <OnboardingScreen
              initialProfile={playerProfile}
              onComplete={handleOnboardingComplete}
              onBackToWelcome={handleReturnHome}
            />
          </motion.div>
        )}

        {phase === 'id_card' && (
          <motion.div
            key="id_card"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <IdCardScreen
              profile={playerProfile}
              showSignupGrantBanner={justClaimedSignupGrant}
              ctaLabel={
                idCardReturnTo === 'profile'
                  ? 'Back to Profile'
                  : 'Enter Agency Game Hub'
              }
              onContinue={() => {
                soundEngine.stopAllSfx();
                if (idCardReturnTo === 'profile') {
                  setPhase('profile');
                } else {
                  setPhase('hub');
                }
              }}
            />
          </motion.div>
        )}

        {phase === 'hub' && (
          <motion.div
            key="hub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <GameHubScreen
              playerProfile={playerProfile}
              miniGameStats={miniGameStats}
              onSelectGame={handleSelectGame}
              onOpenProfile={handleOpenProfile}
              onOpenIdCard={() => {
                soundEngine.stopAllSfx();
                soundEngine.playTransition();
                setJustClaimedSignupGrant(false);
                setIdCardReturnTo('hub');
                setPhase('id_card');
              }}
            />
          </motion.div>
        )}

        {phase === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <ProfileScreen
              profile={playerProfile}
              onSaveProfile={handleSaveProfile}
              onOpenIdCard={() => {
                soundEngine.playTransition();
                setJustClaimedSignupGrant(false);
                setIdCardReturnTo('profile');
                setPhase('id_card');
              }}
              onReplayOnboarding={() => {
                soundEngine.playTransition();
                setPhase('onboarding');
              }}
              onBack={() => setPhase(returnPhase)}
            />
          </motion.div>
        )}

        {phase === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <LoadingScreen subtitle={loadingSubtitle} />
          </motion.div>
        )}

        {phase === 'question' && currentQuestion && session && (
          <motion.div
            key={`question-${currentQuestion.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex-1 flex flex-col"
          >
            <QuestionScreen
              question={currentQuestion}
              questionNumber={currentIndex + 1}
              totalQuestions={session.questions.length}
              onSelectOption={handleSelectOption}
            />
          </motion.div>
        )}

        {phase === 'reaction' && currentQuestion && session && selectedOptionId && (
          <motion.div
            key={`reaction-${currentQuestion.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <ReactionScreen
              question={currentQuestion}
              questionIndex={currentIndex}
              totalQuestions={session.questions.length}
              selectedOptionId={selectedOptionId}
              character={activeCharacter}
              isMiracleRight={isCurrentMiracleRight}
              dialogueOverride={miracleDialogueOverride}
              expressionOverride={miracleExprOverride}
              xpAward={lastXpAward}
              onNext={handleNextQuestion}
            />
          </motion.div>
        )}

        {phase === 'result' && achievement && (
          <motion.div
            key="result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="flex-1 flex flex-col"
          >
            <ResultScreen
              achievement={achievement}
              featuredCharacter={activeCharacter}
              playerProfile={playerProfile}
              sessionXpEarned={sessionXpEarned}
              sessionPointsDelta={sessionPointsDelta}
              sessionUnlockedBadges={sessionUnlockedBadges}
              onOpenProfile={handleOpenProfile}
              onBackToHub={handleOpenHub}
              onPlayAgain={() => void launchFreshSession()}
              isStartingAgain={false}
            />
          </motion.div>
        )}

        {phase === 'game_escape' && (
          <motion.div
            key="game_escape"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <Escape515Game
              playerProfile={playerProfile}
              bestScore={miniGameStats.escape_515?.bestScore ?? 0}
              onComplete={(score, xp, pts) => handleCompleteMiniGame('escape_515', score, xp, pts)}
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_whack' && (
          <motion.div
            key="game_whack"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <RevisionWhackGame
              bestScore={miniGameStats.revision_whack?.bestScore ?? 0}
              onComplete={(score, xp, pts) =>
                handleCompleteMiniGame('revision_whack', score, xp, pts)
              }
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_scaler' && (
          <motion.div
            key="game_scaler"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <LogoScalerGame
              bestScore={miniGameStats.logo_scaler?.bestScore ?? 0}
              onComplete={(score, xp, pts) => handleCompleteMiniGame('logo_scaler', score, xp, pts)}
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_chat' && (
          <motion.div
            key="game_chat"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <SeenOrReplyGame
              bestScore={miniGameStats.seen_or_reply?.bestScore ?? 0}
              onComplete={(score, xp, pts) =>
                handleCompleteMiniGame('seen_or_reply', score, xp, pts)
              }
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_catcher' && (
          <motion.div
            key="game_catcher"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <SingaraCatcherGame
              bestScore={miniGameStats.singara_catcher?.bestScore ?? 0}
              onComplete={(score, xp, pts) =>
                handleCompleteMiniGame('singara_catcher', score, xp, pts)
              }
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_ctrls' && (
          <motion.div
            key="game_ctrls"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <CtrlSPanicGame
              bestScore={miniGameStats.ctrl_s_panic?.bestScore ?? 0}
              onComplete={(score, xp, pts) =>
                handleCompleteMiniGame('ctrl_s_panic', score, xp, pts)
              }
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_pixeleye' && (
          <motion.div
            key="game_pixeleye"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <PixelEyeGame
              bestScore={miniGameStats.pixel_eye?.bestScore ?? 0}
              onComplete={(score, xp, pts) => handleCompleteMiniGame('pixel_eye', score, xp, pts)}
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}

        {phase === 'game_memory' && (
          <motion.div
            key="game_memory"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <PsdMemoryGame
              bestScore={miniGameStats.psd_memory?.bestScore ?? 0}
              onComplete={(score, xp, pts) => handleCompleteMiniGame('psd_memory', score, xp, pts)}
              onBackToHub={handleOpenHub}
              onOpenProfile={handleOpenProfile}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
