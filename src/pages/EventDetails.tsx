import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PlaylistPlayer } from '@/components/PlaylistPlayer';
import { InstallPWAButton } from '@/components/InstallPWAButton';
import { SheetViewer } from '@/components/SheetViewer';
import { ArrowLeft, Plus, Download, Music, CheckCircle2, Search, Edit, Trash2, MoreVertical, Share2, Play, Pause, SkipBack, SkipForward, Repeat, Repeat1 } from 'lucide-react';
import { BottomNavigation } from '@/components/BottomNavigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAudioCache } from '@/hooks/useAudioCache';
import { usePlaylistPlayer, type Track } from '@/hooks/usePlaylistPlayer';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { z } from 'zod';

interface Event {
  id: string;
  name: string;
  date: string;
  location: string | null;
  cover_image_url: string | null;
}

interface Song {
  id: string;
  name: string;
  type: string;
  sheet_music_url: string | null;
}

interface SongAudio {
  id: string;
  song_id: string;
  naipe: string;
  audio_url: string;
  name: string;
}

interface EventSong extends Song {
  event_song_id: string;
  audios: SongAudio[];
}

const typeLabels: Record<string, string> = {
  // Novos tipos
  canto_entrada: 'Canto de Entrada',
  ato_penitencial: 'Ato Penitencial (Kyrie)',
  gloria: 'Glória',
  salmo: 'Salmo Responsorial',
  aclamacao: 'Aclamação ao Evangelho (Aleluia)',
  oferendas: 'Canto das Oferendas (Ofertório)',
  santo: 'Santo',
  cordeiro: 'Cordeiro de Deus',
  comunhao: 'Canto da Comunhão',
  acao_gracas: 'Canto de Ação de Graças',
  final: 'Canto Final (ou de Envio)',
  // Tipos antigos (para retrocompatibilidade)
  entrada: 'Entrada',
  perdao: 'Perdão',
  ofertorio: 'Ofertório',
  outro: 'Outro',
};


const songSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório').max(255, 'Nome muito longo'),
  type: z.string().min(1, 'Tipo é obrigatório'),
});

const typeColors: Record<string, string> = {
  // Novos tipos
  canto_entrada: 'bg-muted text-muted-foreground border-border',
  ato_penitencial: 'bg-muted text-muted-foreground border-border',
  gloria: 'bg-muted text-muted-foreground border-border',
  salmo: 'bg-muted text-muted-foreground border-border',
  aclamacao: 'bg-muted text-muted-foreground border-border',
  oferendas: 'bg-muted text-muted-foreground border-border',
  santo: 'bg-muted text-muted-foreground border-border',
  cordeiro: 'bg-muted text-muted-foreground border-border',
  comunhao: 'bg-muted text-muted-foreground border-border',
  acao_gracas: 'bg-muted text-muted-foreground border-border',
  final: 'bg-muted text-muted-foreground border-border',
  // Tipos antigos (para retrocompatibilidade)
  entrada: 'bg-muted text-muted-foreground border-border',
  perdao: 'bg-muted text-muted-foreground border-border',
  ofertorio: 'bg-muted text-muted-foreground border-border',
  outro: 'bg-muted text-muted-foreground border-border',
};

const naipeColors: Record<string, string> = {
  soprano: 'bg-pink-500/20 text-pink-600 dark:text-pink-400 border-pink-500/30',
  contralto: 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  tenor: 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30',
  baixo: 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30',
};

// Ordem litúrgica dos tipos de música
const liturgicalOrder: Record<string, number> = {
  canto_entrada: 1,
  ato_penitencial: 2,
  gloria: 3,
  salmo: 4,
  aclamacao: 5,
  oferendas: 6,
  santo: 7,
  cordeiro: 8,
  comunhao: 9,
  acao_gracas: 10,
  final: 11,
  // Tipos antigos
  entrada: 12,
  perdao: 13,
  ofertorio: 14,
  outro: 15,
};

const EventDetails = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const isPublicView = location.pathname.startsWith('/public/');
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [songs, setSongs] = useState<EventSong[]>([]);
  const [availableSongs, setAvailableSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedSong, setSelectedSong] = useState<string | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedNaipe, setSelectedNaipe] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newSongName, setNewSongName] = useState('');
  const [newSongType, setNewSongType] = useState('');
  const [isCreatingSong, setIsCreatingSong] = useState(false);
  const [showSheetViewer, setShowSheetViewer] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const navigate = useNavigate();
  const { cacheMultipleAudios, isLoading: isCaching, isCached } = useAudioCache();
  const trackRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  
  
  // Playlist filtrada baseada no naipe selecionado
  const filteredPlaylist = selectedNaipe === 'all' 
    ? tracks 
    : tracks.filter(track => 
        track.naipe.toLowerCase().includes(selectedNaipe.toLowerCase())
      );

  const {
    currentTrack,
    currentTrackIndex,
    isPlaying,
    repeatMode,
    playTrack,
    playNext,
    playPrevious,
    toggleRepeat,
    togglePlay,
    setAudioElement,
  } = usePlaylistPlayer(filteredPlaylist);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (id) {
      fetchEventDetails();
    }
  }, [id]);

  useEffect(() => {
    // Ordena músicas pela ordem litúrgica
    const sortedSongs = [...songs].sort((a, b) => {
      const orderA = liturgicalOrder[a.type] ?? 999;
      const orderB = liturgicalOrder[b.type] ?? 999;
      return orderA - orderB;
    });

    // Constrói a lista de tracks de todas as músicas e áudios
    const allTracks: Track[] = [];
    
    sortedSongs.forEach((song) => {
      song.audios.forEach((audio) => {
        allTracks.push({
          id: audio.id,
          songId: song.id,
          songName: song.name,
          songType: song.type,
          naipe: audio.naipe, // Naipe do áudio (Soprano, Contralto, Tenor, Baixo)
          url: audio.audio_url,
        });
      });
    });
    
    setTracks(allTracks);
  }, [songs]);

  // Auto-scroll to current track
  useEffect(() => {
    if (currentTrackIndex !== null && trackRefs.current[currentTrackIndex]) {
      trackRefs.current[currentTrackIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [currentTrackIndex]);

  const fetchEventDetails = async () => {
    try {
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .single();

      if (eventError) throw eventError;
      setEvent(eventData);

      const { data: eventSongsData, error: eventSongsError } = await supabase
        .from('event_songs')
        .select(`
          id,
          songs (*)
        `)
        .eq('event_id', id);

      if (eventSongsError) throw eventSongsError;

      // Buscar os áudios de cada música
      const songIds = eventSongsData.map((es: any) => es.songs.id);
      const { data: audiosData, error: audiosError } = await supabase
        .from('song_audios')
        .select('*')
        .in('song_id', songIds);

      if (audiosError) throw audiosError;

      // Organizar áudios por música
      const formattedSongs = eventSongsData.map((es: any) => ({
        ...es.songs,
        event_song_id: es.id,
        audios: audiosData?.filter((a: any) => a.song_id === es.songs.id) || [],
      }));
      setSongs(formattedSongs);

      const { data: allSongs, error: allSongsError } = await supabase
        .from('songs')
        .select('*')
        .order('name');

      if (allSongsError) throw allSongsError;
      
      const usedSongIds = formattedSongs.map((s: any) => s.id);
      const available = allSongs.filter((s) => !usedSongIds.includes(s.id));
      setAvailableSongs(available);
    } catch (error: any) {
      toast.error('Erro ao carregar detalhes do evento');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    const publicUrl = `${window.location.origin}/public/events/${id}`;
    navigator.clipboard.writeText(publicUrl);
    toast.success('Link copiado para a área de transferência!');
  };

  const addSongToEvent = async () => {
    if (!selectedSong) return;

    try {
      const { error } = await supabase.from('event_songs').insert([
        {
          event_id: id,
          song_id: selectedSong,
        },
      ]);

      if (error) throw error;

      toast.success('Música adicionada ao evento!');
      setShowAddDialog(false);
      setSelectedSong(null);
      setSearchQuery('');
      fetchEventDetails();
    } catch (error: any) {
      toast.error('Erro ao adicionar música');
    }
  };

  const createAndAddSongToEvent = async () => {
    try {
      const validatedData = songSchema.parse({
        name: newSongName,
        type: newSongType,
      });

      setIsCreatingSong(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data: songData, error: songError } = await supabase
        .from('songs')
        .insert([
          {
            user_id: user.id,
            name: validatedData.name,
            type: validatedData.type,
            notes: '',
            sheet_music_url: null,
          },
        ])
        .select()
        .single();

      if (songError) throw songError;

      const { error: eventSongError } = await supabase.from('event_songs').insert([
        {
          event_id: id,
          song_id: songData.id,
        },
      ]);

      if (eventSongError) throw eventSongError;

      toast.success('Música criada e adicionada ao evento!');
      setShowAddDialog(false);
      setNewSongName('');
      setNewSongType('');
      fetchEventDetails();
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error('Erro ao criar música');
      }
    } finally {
      setIsCreatingSong(false);
    }
  };

  const removeSongFromEvent = async (eventSongId: string) => {
    try {
      const { error } = await supabase
        .from('event_songs')
        .delete()
        .eq('id', eventSongId);

      if (error) throw error;

      toast.success('Música removida do evento!');
      fetchEventDetails();
    } catch (error: any) {
      toast.error('Erro ao remover música');
    }
  };


  const filteredAvailableSongs = availableSongs.filter(song =>
    song.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const naipeOptions = ['Soprano', 'Contralto', 'Tenor', 'Baixo'];

  const getFilteredTracks = () => {
    return filteredPlaylist;
  };

  const handleDownloadAll = async () => {
    const allAudioUrls = tracks.map(track => track.url);

    if (allAudioUrls.length === 0) {
      toast.error('Nenhum áudio disponível para download');
      return;
    }

    await cacheMultipleAudios(allAudioUrls);
  };

  const deleteEvent = async () => {
    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Evento excluído com sucesso!');
      navigate('/events');
    } catch (error: any) {
      toast.error('Erro ao excluir evento');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Evento não encontrado</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header com gradiente e imagem de capa */}
      <div className="relative">
        <div className="gradient-header relative flex h-64 items-end overflow-hidden">
          {event.cover_image_url && (
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${event.cover_image_url})` }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-background" />
            </div>
          )}
          
          <div className="relative z-10 w-full px-4 pb-6">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate(isPublicView ? '/auth' : '/events')} 
              className="absolute left-4 top-4 h-8 w-8 rounded-full bg-black/40 text-white hover:bg-black/60"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            
            <h1 className="mb-2 text-2xl font-bold">{event.name}</h1>
            <div className="flex items-center gap-2 text-sm text-white/80">
              <span>{format(new Date(event.date), "dd 'de' MMMM, yyyy", { locale: ptBR })}</span>
              <span>•</span>
              <span>{tracks.length} músicas</span>
              {(() => {
                const cachedCount = tracks.filter(t => isCached(t.url)).length;
                if (cachedCount > 0) {
                  return (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500">
                          <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                        </div>
                        <span>{cachedCount} offline</span>
                      </div>
                    </>
                  );
                }
                return null;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Barra de ações - agora rola com a página */}
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-4">
          <Button
            onClick={() => {
              if (filteredPlaylist.length > 0) {
                if (currentTrackIndex === null) {
                  playTrack(0);
                } else {
                  togglePlay();
                }
              }
            }}
            disabled={filteredPlaylist.length === 0}
            className="h-14 w-14 rounded-full bg-primary p-0 hover:scale-105 hover:bg-primary-hover"
          >
            {isPlaying ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="black">
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="black">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            )}
          </Button>

          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDownloadAll}
              disabled={isCaching || tracks.length === 0}
              className="text-muted-foreground hover:text-foreground"
            >
              <Download className="h-6 w-6" />
            </Button>
          )}
          
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <MoreVertical className="h-6 w-6" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => navigate(`/events/edit/${id}`)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Editar evento
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowDeleteDialog(true)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Excluir evento
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowAddDialog(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar música
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleShare}>
                  <Share2 className="mr-2 h-4 w-4" />
                  Compartilhar evento
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Music className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedNaipe} onValueChange={setSelectedNaipe}>
            <SelectTrigger className="w-[140px] border-muted bg-transparent text-sm">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {naipeOptions.map((naipe) => (
                <SelectItem key={naipe} value={naipe}>
                  {naipe}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista de músicas - agora rola naturalmente */}
      <div className="space-y-0 pb-4">
        {songs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">Nenhuma música adicionada a este evento</p>
            {user && (
              <Button
                onClick={() => setShowAddDialog(true)}
                className="mt-4 rounded-full bg-primary px-6 py-6 font-bold text-primary-foreground hover:bg-primary-hover"
              >
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Música
              </Button>
            )}
          </div>
        ) : (
          // Agrupar por tipo de música
          (() => {
            const songsByType: Record<string, Track[]> = {};
            getFilteredTracks().forEach(track => {
              if (!songsByType[track.songType]) {
                songsByType[track.songType] = [];
              }
              songsByType[track.songType].push(track);
            });

            // Ordenar tipos pela ordem litúrgica
            const sortedTypes = Object.keys(songsByType).sort((a, b) => {
              const orderA = liturgicalOrder[a] ?? 999;
              const orderB = liturgicalOrder[b] ?? 999;
              return orderA - orderB;
            });

            return sortedTypes.map((type) => (
              <div key={type} className="mb-6">
                <h2 className="px-4 py-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {typeLabels[type]}
                </h2>
                <div className="border-t border-border">
                  {songsByType[type].map((track, index) => {
                    const globalIndex = filteredPlaylist.findIndex(t => t.id === track.id);
                    return (
                      <div
                        key={track.id}
                        ref={(el) => {
                          trackRefs.current[globalIndex] = el;
                        }}
                        onClick={() => playTrack(globalIndex)}
                        className={`flex items-center gap-3 border-b border-border px-4 py-3 active:bg-muted ${
                          currentTrackIndex === globalIndex ? '' : 'cursor-pointer'
                        }`}
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <div className="flex-1 min-w-0">
                              <p className={`truncate font-medium ${
                                currentTrackIndex === globalIndex ? 'text-primary' : 'text-foreground'
                              }`}>
                                {track.songName}
                              </p>
                              <p className="truncate text-sm text-muted-foreground">
                                {track.naipe}
                              </p>
                            </div>
                            {isCached(track.url) && (
                              <div 
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500"
                                title="Disponível offline"
                              >
                                <CheckCircle2 className="h-4 w-4 text-white" />
                              </div>
                            )}
                          </div>
                        {user && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                }}
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              >
                                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="12" cy="12" r="1"></circle>
                                  <circle cx="12" cy="5" r="1"></circle>
                                  <circle cx="12" cy="19" r="1"></circle>
                                </svg>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="z-50">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const song = songs.find(s => s.id === track.songId);
                                  if (song) {
                                    navigate(`/songs/${song.id}/edit?eventId=${id}`);
                                  }
                                }}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Editar música
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const song = songs.find(s => s.id === track.songId);
                                  if (song) {
                                    removeSongFromEvent(song.event_song_id);
                                  }
                                }}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Remover do evento
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ));
          })()
        )}
      </div>

      {/* Mini Player Fixo - acima da navegação */}
      {currentTrack && (
        <div className="fixed bottom-16 left-0 right-0 z-30 bg-[#282828]">
          {/* Barra de progresso */}
          <div 
            className="group relative h-1 w-full cursor-pointer bg-[#4d4d4d] hover:h-1.5 transition-all"
            onClick={(e) => {
              if (!audioRef.current || !duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const percent = (e.clientX - rect.left) / rect.width;
              const newTime = percent * duration;
              audioRef.current.currentTime = newTime;
              setCurrentTime(newTime);
            }}
          >
            <div 
              className="h-full bg-primary transition-all"
              style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>

          <div className="flex items-center gap-3 px-4 py-3">
            <div 
              className="gradient-card flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded"
              onClick={() => {
                const song = songs.find(s => s.id === currentTrack.songId);
                if (song?.sheet_music_url) {
                  setShowSheetViewer(true);
                } else {
                  toast.info('Nenhuma partitura disponível para esta música');
                }
              }}
            >
              <span className="text-sm text-white">♫</span>
            </div>

            <div className="min-w-0 flex-1 cursor-pointer" onClick={() => {
              const song = songs.find(s => s.id === currentTrack.songId);
              if (song?.sheet_music_url) {
                setShowSheetViewer(true);
              }
            }}>
              <p className="truncate text-sm font-medium text-white">
                {currentTrack.songName}
              </p>
              <p className="truncate text-xs text-[#a7a7a7]">
                {currentTrack.naipe}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={playPrevious}
                className="text-white"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button onClick={togglePlay} className="text-white">
                {isPlaying ? (
                  <Pause className="h-8 w-8" fill="white" />
                ) : (
                  <Play className="ml-0.5 h-8 w-8" fill="white" />
                )}
              </button>

              <button onClick={playNext} className="text-white">
                <SkipForward className="h-5 w-5" />
              </button>

              <button 
                onClick={toggleRepeat}
                className={`${repeatMode !== 'off' ? 'text-primary' : 'text-white/60'}`}
                title={
                  repeatMode === 'off' ? 'Sem repetição' :
                  repeatMode === 'playlist' ? 'Repetir playlist' :
                  'Repetir música'
                }
              >
                {repeatMode === 'track' ? (
                  <Repeat1 className="h-5 w-5" />
                ) : (
                  <Repeat className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
          
          {/* Audio player oculto - controla o áudio */}
          <div style={{ display: 'none' }}>
            <PlaylistPlayer
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              repeatMode={repeatMode}
              onPlayPause={togglePlay}
              onNext={playNext}
              onPrevious={playPrevious}
              onToggleRepeat={toggleRepeat}
              onTrackEnd={playNext}
              onSetAudioElement={(audio) => {
                audioRef.current = audio;
                setAudioElement(audio);
                if (audio) {
                  audio.addEventListener('timeupdate', () => {
                    setCurrentTime(audio.currentTime);
                  });
                  audio.addEventListener('loadedmetadata', () => {
                    setDuration(audio.duration);
                  });
                  audio.addEventListener('durationchange', () => {
                    setDuration(audio.duration);
                  });
                }
              }}
              showDownloadButton={true}
              sheetMusicUrl={songs.find(s => s.id === currentTrack.songId)?.sheet_music_url || null}
            />
          </div>
        </div>
      )}

      <BottomNavigation />

      {user && (
        <>
          <AlertDialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <AlertDialogContent className="max-w-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle>Adicionar Música</AlertDialogTitle>
                <AlertDialogDescription>
                  Escolha uma música existente ou crie uma nova
                </AlertDialogDescription>
              </AlertDialogHeader>
              
              <Tabs defaultValue="existing" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="existing">Música Existente</TabsTrigger>
                  <TabsTrigger value="new">Nova Música</TabsTrigger>
                </TabsList>
                
                <TabsContent value="existing" className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar música..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  
                  <div className="max-h-[300px] space-y-2 overflow-y-auto">
                    {filteredAvailableSongs.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">
                        {searchQuery ? 'Nenhuma música encontrada' : 'Todas as músicas já foram adicionadas'}
                      </p>
                    ) : (
                      filteredAvailableSongs.map((song) => (
                        <Card
                          key={song.id}
                          onClick={() => setSelectedSong(song.id)}
                          className={`cursor-pointer p-3 transition-all ${
                            selectedSong === song.id
                              ? 'border-primary bg-primary/10'
                              : 'hover:bg-accent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{song.name}</span>
                            <Badge className={typeColors[song.type]}>
                              {typeLabels[song.type]}
                            </Badge>
                          </div>
                        </Card>
                      ))
                    )}
                  </div>
                  
                  <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => {
                      setSelectedSong(null);
                      setSearchQuery('');
                    }}>
                      Cancelar
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={addSongToEvent}
                      disabled={!selectedSong}
                      className="gradient-primary"
                    >
                      Adicionar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </TabsContent>
                
                <TabsContent value="new" className="space-y-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nome da Música</label>
                      <Input
                        placeholder="Digite o nome da música"
                        value={newSongName}
                        onChange={(e) => setNewSongName(e.target.value)}
                        maxLength={255}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tipo</label>
                      <Select value={newSongType} onValueChange={setNewSongType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(typeLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => {
                      setNewSongName('');
                      setNewSongType('');
                    }}>
                      Cancelar
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={createAndAddSongToEvent}
                      disabled={!newSongName.trim() || !newSongType || isCreatingSong}
                      className="gradient-primary"
                    >
                      {isCreatingSong ? 'Criando...' : 'Criar e Adicionar'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </TabsContent>
              </Tabs>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                <AlertDialogDescription>
                  Tem certeza que deseja excluir este evento? Esta ação não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={deleteEvent}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}

      {/* Sheet Viewer em tela cheia */}
      {showSheetViewer && currentTrack && (
        <SheetViewer
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayPause={togglePlay}
          onNext={playNext}
          onPrevious={playPrevious}
          onClose={() => setShowSheetViewer(false)}
          onTrackEnd={playNext}
          sheetMusicUrl={songs.find(s => s.id === currentTrack.songId)?.sheet_music_url || ''}
          allTracks={filteredPlaylist}
          currentTrackIndex={currentTrackIndex}
          onTrackSelect={playTrack}
        />
      )}
    </div>
  );
};

export default EventDetails;