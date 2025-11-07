import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { BottomNavigation } from '@/components/BottomNavigation';
import { Plus, Music, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { InstallPWAButton } from '@/components/InstallPWAButton';

interface SongTypeAlbum {
  type: string;
  count: number;
}

const typeLabels: Record<string, string> = {
  canto_entrada: 'Canto de Entrada',
  ato_penitencial: 'Ato Penitencial',
  gloria: 'Glória',
  salmo: 'Salmo Responsorial',
  aclamacao: 'Aclamação ao Evangelho',
  oferendas: 'Canto das Oferendas',
  santo: 'Santo',
  cordeiro: 'Cordeiro de Deus',
  comunhao: 'Canto da Comunhão',
  acao_gracas: 'Canto de Ação de Graças',
  final: 'Canto Final',
  entrada: 'Entrada',
  perdao: 'Perdão',
  ofertorio: 'Ofertório',
  outro: 'Outro',
};

const typeGradients: Record<string, string> = {
  canto_entrada: 'from-blue-500 to-blue-700',
  ato_penitencial: 'from-purple-500 to-purple-700',
  gloria: 'from-amber-500 to-amber-700',
  salmo: 'from-green-500 to-green-700',
  aclamacao: 'from-yellow-500 to-yellow-700',
  oferendas: 'from-orange-500 to-orange-700',
  santo: 'from-red-500 to-red-700',
  cordeiro: 'from-pink-500 to-pink-700',
  comunhao: 'from-indigo-500 to-indigo-700',
  acao_gracas: 'from-teal-500 to-teal-700',
  final: 'from-cyan-500 to-cyan-700',
  entrada: 'from-blue-500 to-blue-700',
  perdao: 'from-purple-500 to-purple-700',
  ofertorio: 'from-orange-500 to-orange-700',
  outro: 'from-gray-500 to-gray-700',
};

const Songs = () => {
  const [songTypes, setSongTypes] = useState<SongTypeAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  useEffect(() => {
    fetchSongTypes();
  }, []);

  const fetchSongTypes = async () => {
    try {
      const { data, error } = await supabase
        .from('songs')
        .select('type');

      if (error) throw error;

      // Agrupar por tipo e contar
      const typeCount = (data || []).reduce((acc: Record<string, number>, song) => {
        acc[song.type] = (acc[song.type] || 0) + 1;
        return acc;
      }, {});

      const albums = Object.entries(typeCount).map(([type, count]) => ({
        type,
        count,
      }));

      setSongTypes(albums);
    } catch (error: any) {
      toast.error('Erro ao carregar biblioteca');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#121212]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] pb-32">
      <header className="sticky top-0 z-10 bg-[#121212] px-6 py-4">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between">
          <div className="flex items-center gap-3">
            <Music className="h-8 w-8 text-[#1DB954]" />
            <h1 className="text-2xl font-bold text-white">Biblioteca</h1>
          </div>
          <div className="flex items-center gap-2">
            <InstallPWAButton size="icon" showText={false} />
            {user && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut}
                className="text-white hover:bg-white/10"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6">
        {songTypes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 rounded-full bg-[#1DB954]/10 p-6">
              <Music className="h-12 w-12 text-[#1DB954]" />
            </div>
            <h2 className="mb-2 text-2xl font-bold text-white">Nenhuma música ainda</h2>
            <p className="mb-6 text-[#a7a7a7]">
              Cadastre músicas para começar sua biblioteca
            </p>
            {user && (
              <Button
                onClick={() => navigate('/songs/new')}
                className="rounded-full bg-[#1DB954] px-6 py-6 text-base font-bold text-black hover:scale-105 hover:bg-[#1ed760]"
              >
                <Plus className="mr-2 h-5 w-5" />
                Cadastrar Música
              </Button>
            )}
            {!user && (
              <Button
                onClick={() => navigate('/auth')}
                className="rounded-full bg-[#1DB954] px-6 py-6 text-base font-bold text-black hover:scale-105 hover:bg-[#1ed760]"
              >
                Fazer Login para Cadastrar Músicas
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {songTypes.map((album) => (
                <div
                  key={album.type}
                  onClick={() => navigate(`/songs/type/${album.type}`)}
                  className="group cursor-pointer transition-all"
                >
                  <div className={`relative mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${typeGradients[album.type]} shadow-lg`}>
                    <Music className="h-16 w-16 text-white/90" />
                    <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="line-clamp-2 text-sm font-semibold text-white">
                      {typeLabels[album.type]}
                    </h3>
                    <p className="truncate text-xs text-[#a7a7a7]">
                      {album.count} {album.count === 1 ? 'música' : 'músicas'}
                    </p>
                  </div>
                 </div>
               ))}
            </div>
            {user && (
              <Button
                onClick={() => navigate('/songs/new')}
                className="mt-8 rounded-full bg-[#1DB954] px-6 py-6 text-base font-bold text-black hover:scale-105 hover:bg-[#1ed760]"
              >
                <Plus className="mr-2 h-5 w-5" />
                Cadastrar Música
              </Button>
            )}
          </>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
};

export default Songs;