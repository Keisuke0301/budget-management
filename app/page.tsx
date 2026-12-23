"use client";

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { TotalsCard } from './components/TotalsCard';
import { CalendarCard } from './components/CalendarCard';
import { ExpenseModal } from './components/ExpenseModal';
import { HistoryModal } from './components/HistoryModal';
import { ChoreModal } from './components/ChoreModal';
import { ChoreBubbleGame } from './components/ChoreBubbleGame';
import { ChoreHistoryModal } from './components/ChoreHistoryModal';
import { ChoreStatsModal } from './components/ChoreStatsModal';
import { TabNavigation } from './components/TabNavigation';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { ChevronRight, History, Plus, Trophy } from 'lucide-react';
import { MasterCategory, PetInfo, PetItem, DiaryRecord, PlantInfo } from './types';
import RewardsScreen from './components/RewardsScreen';
import Gacha from './components/Gacha';
import PetLogScreen, { PetAddModal, PetHistoryModal, PetRecordModal, PetEditModal } from './components/PetLogScreen';
import GardenScreen, { PlantAddModal, PlantHistoryModal, PlantRecordModal, PlantEditModal } from './components/GardenScreen';
import DiaryScreen from './components/DiaryScreen';
import { DiaryModal } from './components/DiaryModal';


export interface MonthlyExpense {
  created_at: string;
  category: string;
  amount: number;
}

// データの方を定義しておくと、コードが書きやすくなります
export interface InitialData {
  foodBudget: number;
  dailyGoodsBudget: number;
  weeklyFoodUsage: number;
  weeklyDailyGoodsUsage: number;
  monthlyFoodUsage: number;
  monthlyDailyGoodsUsage: number;
  numberOfWeeks: number;
  weekNumber: number;
  todayTime: number;
  startOfWeekTime: number;
  endOfWeekTime: number;
  startOfMonthTime: number;
  endOfMonthTime: number;
  pets: PetInfo[];
  petItems: PetItem[];
  plants: PlantInfo[];
  todayChoreCounts: Record<string, number>;
  monthlyExpenses?: MonthlyExpense[];
}

export default function Home() {
  const [data, setData] = useState<InitialData | null>(null);
  const [choreMasterData, setChoreMasterData] = useState<MasterCategory[]>([]);
  const [todayChoreCounts, setTodayChoreCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isChoreModalOpen, setIsChoreModalOpen] = useState(false);
  const [isChoreHistoryModalOpen, setIsChoreHistoryModalOpen] = useState(false);
  const [isChoreStatsModalOpen, setIsChoreStatsModalOpen] = useState(false);
  
  // ペット関連のステート
  const [isPetAddModalOpen, setIsPetAddModalOpen] = useState(false);
  const [isPetHistoryModalOpen, setIsPetHistoryModalOpen] = useState(false);
  const [isPetRecordModalOpen, setIsPetRecordModalOpen] = useState(false);
  const [isPetEditModalOpen, setIsPetEditModalOpen] = useState(false);
  const [selectedPet, setSelectedPet] = useState<PetInfo | null>(null);
  const [petRefreshTrigger, setPetRefreshTrigger] = useState(0);
  const [pets, setPets] = useState<PetInfo[]>([]);
  const [petItems, setPetItems] = useState<PetItem[]>([]);

  // 菜園関連のステート
  const [isPlantAddModalOpen, setIsPlantAddModalOpen] = useState(false);
  const [isPlantHistoryModalOpen, setIsPlantHistoryModalOpen] = useState(false);
  const [isPlantRecordModalOpen, setIsPlantRecordModalOpen] = useState(false);
  const [isPlantEditModalOpen, setIsPlantEditModalOpen] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<PlantInfo | null>(null);
  const [plantRefreshTrigger, setPlantRefreshTrigger] = useState(0);
  const [plants, setPlants] = useState<PlantInfo[]>([]);

  // 日記関連のステート
  const [isDiaryModalOpen, setIsDiaryModalOpen] = useState(false);
  const [selectedDiary, setSelectedDiary] = useState<DiaryRecord | null>(null);
  const [diaryRefreshTrigger, setDiaryRefreshTrigger] = useState(0);

  const [choreRefreshTrigger, setChoreRefreshTrigger] = useState(0);
  const [dataUpdatedAt, setDataUpdatedAt] = useState(0);
  const [activeTab, setActiveTab] = useState<'budget' | 'chores' | 'pet' | 'diary' | 'garden'>('budget');

  const fetchChoreMasterData = useCallback(async () => {
    try {
      const choreMasterRes = await fetch('/api/initial-data/chores');
      if (!choreMasterRes.ok) {
        throw new Error("家事マスターデータの取得に失敗しました");
      }
      const choreMasterResult = await choreMasterRes.json();
      setChoreMasterData(choreMasterResult);
    } catch (e: unknown) {
      console.error('Failed to fetch chore master data:', e);
    }
  }, []);

  const fetchData = useCallback(async () => {
    // データ更新時にもローディング状態がわかるようにする
    setLoading(true);
    setError(null);
    try {
      const initRes = await fetch('/api/initial-data');

      if (!initRes.ok) throw new Error("初期データの取得に失敗しました");

      const initResult = await initRes.json();

      setData(initResult);
      setPets(initResult.pets || []);
      setPetItems(initResult.petItems || []);
      setPlants(initResult.plants || []);
      setTodayChoreCounts(initResult.todayChoreCounts || {});
      setDataUpdatedAt(Date.now());
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // 家事マスターデータは初期表示をブロックせずバックグラウンドで初回のみ取得
    fetchChoreMasterData();
  }, [fetchData, fetchChoreMasterData]);

  const handleChoreUpdate = () => {
    setChoreRefreshTrigger(Date.now());
  };

  const handlePetUpdate = () => {
    setPetRefreshTrigger(Date.now());
    fetchData(); // ペット更新時も全体データを再取得してpetsステートを同期
  };

  const handlePlantUpdate = () => {
    setPlantRefreshTrigger(Date.now());
    fetchData(); // 植物更新時も全体データを再取得してplantsステートを同期
  };

  const handleDiaryUpdate = () => {
    setDiaryRefreshTrigger(Date.now());
  };

  const renderContent = () => {
    // 初回ロード時のみスケルトンを表示
    if (loading && !data) {
      return (
        <div className="flex flex-col gap-4 p-4">
          <div className="h-40 bg-slate-100 animate-pulse rounded-3xl" />
          <div className="h-64 bg-slate-100 animate-pulse rounded-3xl" />
        </div>
      );
    }

    if (error) {
      return <p className="text-center p-8 text-red-500 font-bold">エラー: {error}</p>;
    }

    if (activeTab === 'diary') {
      return (
        <DiaryScreen 
          refreshTrigger={diaryRefreshTrigger} 
          onEdit={(entry) => {
            setSelectedDiary(entry);
            setIsDiaryModalOpen(true);
          }}
        />
      );
    }

    if (activeTab === 'garden') {
      return (
        <GardenScreen 
          plants={plants}
          isLoading={loading && plants.length === 0}
          onOpenRecord={(plant) => {
            setSelectedPlant(plant);
            setIsPlantRecordModalOpen(true);
          }}
          onOpenHistory={(plant) => {
            setSelectedPlant(plant);
            setIsPlantHistoryModalOpen(true);
          }}
          onOpenAddPlant={() => setIsPlantAddModalOpen(true)}
          onOpenEdit={(plant) => {
            setSelectedPlant(plant);
            setIsPlantEditModalOpen(true);
          }}
          onUpdate={handlePlantUpdate}
          refreshTrigger={plantRefreshTrigger}
        />
      );
    }

    if (activeTab === 'pet') {
      return (
        <PetLogScreen 
          pets={pets}
          isLoading={loading && pets.length === 0}
          onOpenRecord={(pet) => {
            setSelectedPet(pet);
            setIsPetRecordModalOpen(true);
          }}
          onOpenHistory={(pet) => {
            setSelectedPet(pet);
            setIsPetHistoryModalOpen(true);
          }}
          onOpenAddPet={() => setIsPetAddModalOpen(true)}
          onOpenEdit={(pet) => {
            setSelectedPet(pet);
            setIsPetEditModalOpen(true);
          }}
          refreshTrigger={petRefreshTrigger}
        />
      );
    }

    if (activeTab === 'chores') {
      return (
        <div className="flex flex-col gap-6">
          {choreMasterData.length > 0 && (
            <ChoreBubbleGame 
              onUpdate={handleChoreUpdate} 
              refreshTrigger={choreRefreshTrigger}
              masterData={choreMasterData}
              initialCounts={todayChoreCounts}
            />
          )}
          {/* スペーサー */}
          <div className="h-10"></div>
        </div>
      );
    }

    if (!data) {
      return <p className="text-center p-8 text-slate-400">データがありません。</p>;
    }

    return (
      <div className="flex flex-col gap-3.5">
        <CalendarCard data={data} />
        <TotalsCard data={data} />
        <div className="flex items-stretch gap-2.5 pt-0.5">
          <Button
            id="history-fab"
            variant="outline"
            className="h-14 shrink-0 rounded-2xl border border-slate-200/80 bg-white/95 px-4 text-slate-700 font-bold shadow-[0_2px_12px_rgba(15,23,42,0.05)] hover:bg-slate-50 hover:border-slate-300/90 active:scale-[0.97] transition-all flex items-center justify-center gap-2.5"
            onClick={() => setIsHistoryModalOpen(true)}
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <History className="size-4" strokeWidth={2.3} />
            </span>
            <span className="text-sm tracking-tight">履歴</span>
          </Button>
          <Button
            id="add-expense-fab"
            className="flex-1 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 px-4 text-white font-bold shadow-[0_10px_22px_-8px_rgba(79,70,229,0.6)] ring-1 ring-inset ring-white/20 hover:brightness-105 active:scale-[0.97] transition-all flex items-center justify-between gap-2"
            onClick={() => setIsExpenseModalOpen(true)}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/20 text-white">
                <Plus className="size-5" strokeWidth={2.6} />
              </span>
              <span className="text-[15px] tracking-tight">支出を追加</span>
            </span>
            <ChevronRight className="size-4 text-white/75" strokeWidth={2.5} />
          </Button>
        </div>
        {/* 下部タブナビゲーションと重ならないためのスペーサー */}
        <div className="h-24"></div>
      </div>
    );
  };

  return (
    <>
      <Toaster position="top-center" />
      <header className="relative h-11 w-full overflow-hidden bg-[#FBD22A] border-b border-[#E5BC1C]/60 shadow-[0_2px_8px_rgba(128,42,45,0.08)]">
        {/* 温かみのある背景グラデーション */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 20% 50%, rgba(255, 248, 176, 0.4) 0%, transparent 55%)",
          }}
        />

        <div className="relative mx-auto flex h-full w-full max-w-[580px] items-center justify-center px-4">
          {/* タイトル背景のキャラクター画像（見切れなし・元の高さ44px内に全体が収まる） */}
          <div className="pointer-events-none absolute inset-y-0 right-3 sm:right-6 flex items-center py-0.5">
            <div className="relative h-full aspect-square overflow-hidden">
              <Image
                src="/images/title-bg.jpg"
                alt=""
                aria-hidden="true"
                width={400}
                height={400}
                priority
                className="h-full w-full object-contain object-center select-none"
              />
              {/* 左右の端のみ背景色 #FBD22A に自然に馴染ませるフェード */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to right, #FBD22A 0%, transparent 8%, transparent 92%, #FBD22A 100%)",
                }}
              />
            </div>
          </div>

          {/* タイトル */}
          <div className="relative z-10 flex flex-col items-center">
            <h1 className="relative group cursor-default rounded-full bg-[#FFF8B0]/85 px-4 py-0.5 shadow-[0_1px_6px_rgba(91,48,40,0.12)] ring-1 ring-[#802A2D]/15 backdrop-blur-[2px]">
              <span
                className="text-xl font-black tracking-tighter text-[#5B3028] leading-tight block"
                style={{ textShadow: "0 1px 0 rgba(255,255,255,0.65)" }}
              >
                Family Hub
              </span>
              {/* ベレー帽カラーの下線アクセント */}
              <div className="mx-auto mt-0.5 h-0.5 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#802A2D]/70 to-transparent transition-all duration-500 group-hover:w-full" />
            </h1>
          </div>
        </div>
      </header>
      
      <div className="container">
        {renderContent()}
      </div>

      {activeTab === 'chores' && (
        <>
          <Button id="chore-stats-fab" className="fab stats-fab" onClick={() => setIsChoreStatsModalOpen(true)}>
            <span className="text-[30px] leading-none flex items-center justify-center">🏆</span>
          </Button>
          <Button id="chore-history-fab" className="fab history-fab" onClick={() => setIsChoreHistoryModalOpen(true)}>
            📜
          </Button>
          <Button id="chore-fab" className="fab" onClick={() => setIsChoreModalOpen(true)}>
            ＋
          </Button>
        </>
      )}

      {activeTab === 'pet' && (
        <>
          <Button id="pet-history-fab" className="fab history-fab" onClick={() => setIsPetHistoryModalOpen(true)}>
            📜
          </Button>
          <Button id="pet-add-fab" className="fab" onClick={() => setIsPetAddModalOpen(true)}>
            ＋
          </Button>
        </>
      )}

      {activeTab === 'garden' && (
        <>
          <Button id="plant-history-fab" className="fab history-fab" onClick={() => setIsPlantHistoryModalOpen(true)}>
            📜
          </Button>
          <Button id="plant-add-fab" className="fab" onClick={() => setIsPlantAddModalOpen(true)}>
            ＋
          </Button>
        </>
      )}

      {activeTab === 'diary' && (
        <>
          <Button id="diary-fab" className="fab" onClick={() => {
            setSelectedDiary(null);
            setIsDiaryModalOpen(true);
          }}>
            ＋
          </Button>
        </>
      )}

      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* 支出記録モーダル */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSuccess={fetchData}
      />

      {/* 履歴モーダル */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onDataChange={fetchData}
        dataUpdatedAt={dataUpdatedAt}
      />

      {/* 家事記録モーダル */}
      <ChoreModal
        isOpen={isChoreModalOpen}
        onClose={() => setIsChoreModalOpen(false)}
        onSuccess={handleChoreUpdate}
        masterData={choreMasterData}
      />

      {/* 家事履歴モーダル */}
      <ChoreHistoryModal
        isOpen={isChoreHistoryModalOpen}
        onClose={() => setIsChoreHistoryModalOpen(false)}
        refreshTrigger={choreRefreshTrigger}
        onDeleteSuccess={handleChoreUpdate}
      />

      {/* 家事実績モーダル */}
      <ChoreStatsModal
        isOpen={isChoreStatsModalOpen}
        onClose={() => setIsChoreStatsModalOpen(false)}
        refreshTrigger={choreRefreshTrigger}
        onGachaDraw={handleChoreUpdate}
      />

      {/* ペット関連モーダル */}
      <PetAddModal 
        isOpen={isPetAddModalOpen} 
        onClose={() => setIsPetAddModalOpen(false)} 
        onSuccess={handlePetUpdate} 
      />
      <PetHistoryModal 
        isOpen={isPetHistoryModalOpen} 
        onClose={() => setIsPetHistoryModalOpen(false)} 
        pet={selectedPet} 
        onRefresh={handlePetUpdate}
      />
      <PetRecordModal 
        isOpen={isPetRecordModalOpen} 
        onClose={() => setIsPetRecordModalOpen(false)} 
        pet={selectedPet}
        recordItems={petItems}
        onSuccess={handlePetUpdate}
      />
      <PetEditModal 
        isOpen={isPetEditModalOpen} 
        onClose={() => setIsPetEditModalOpen(false)} 
        pet={selectedPet}
        onSuccess={handlePetUpdate}
      />

      {/* 日記記録モーダル */}
      <DiaryModal
        isOpen={isDiaryModalOpen}
        onClose={() => {
          setIsDiaryModalOpen(false);
          setSelectedDiary(null);
        }}
        onSuccess={handleDiaryUpdate}
        initialData={selectedDiary}
      />

      {/* 菜園関連モーダル */}
      <PlantAddModal 
        isOpen={isPlantAddModalOpen} 
        onClose={() => setIsPlantAddModalOpen(false)} 
        onSuccess={handlePlantUpdate} 
      />
      <PlantHistoryModal 
        isOpen={isPlantHistoryModalOpen} 
        onClose={() => setIsPlantHistoryModalOpen(false)} 
        plant={selectedPlant} 
        onRefresh={handlePlantUpdate}
      />
      <PlantRecordModal 
        isOpen={isPlantRecordModalOpen} 
        onClose={() => setIsPlantRecordModalOpen(false)} 
        plant={selectedPlant}
        onSuccess={handlePlantUpdate}
      />
      <PlantEditModal 
        isOpen={isPlantEditModalOpen} 
        onClose={() => setIsPlantEditModalOpen(false)} 
        plant={selectedPlant}
        onSuccess={handlePlantUpdate}
      />
    </>
  );
}
