import { create } from 'zustand';

export type PieceSet = 'classic' | 'neubrutalist' | 'minimal' | '3d';

interface PieceSetState {
  downloadedSets: PieceSet[];
  currentSet: PieceSet;
  isDownloading: boolean;
  downloadProgress: number;
  downloadPieceSet: (set: PieceSet) => Promise<void>;
  setCurrentSet: (set: PieceSet) => void;
  initializePieceSets: () => void;
}

const PIECE_SET_URLS: Record<PieceSet, string> = {
  classic: '',
  neubrutalist: 'https://cdn.example.com/pieces/neubrutalist.zip',
  minimal: 'https://cdn.example.com/pieces/minimal.zip',
  '3d': 'https://cdn.example.com/pieces/3d.zip',
};

export const usePieceSetStore = create<PieceSetState>((set, get) => ({
  downloadedSets: ['classic'],
  currentSet: 'classic',
  isDownloading: false,
  downloadProgress: 0,

  downloadPieceSet: async (pieceSet: PieceSet) => {
    const { downloadedSets, isDownloading } = get();

    if (downloadedSets.includes(pieceSet) || isDownloading) {
      return;
    }

    set({ isDownloading: true, downloadProgress: 0 });

    try {
      const url = PIECE_SET_URLS[pieceSet];

      // Simulate download progress for demo
      // In production, use a proper download manager
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(resolve => setTimeout(resolve as any, 100));
        set({ downloadProgress: i });
      }

      set(state => ({
        downloadedSets: [...state.downloadedSets, pieceSet],
        isDownloading: false,
        downloadProgress: 100,
      }));
    } catch (error) {
      set({ isDownloading: false, downloadProgress: 0 });
      console.error('Failed to download piece set:', error);
    }
  },

  setCurrentSet: (pieceSet: PieceSet) => {
    const { downloadedSets } = get();
    if (downloadedSets.includes(pieceSet)) {
      set({ currentSet: pieceSet });
    }
  },

  initializePieceSets: () => {
    // Only classic is bundled - others downloaded on demand
    set({ downloadedSets: ['classic'], currentSet: 'classic' });
  },
}));
