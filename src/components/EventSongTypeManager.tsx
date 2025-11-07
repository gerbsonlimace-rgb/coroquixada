import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { z } from 'zod';
import { toast } from 'sonner';

const songSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório').max(255, 'Nome muito longo'),
});

interface Song {
  id: string;
  name: string;
  type: string;
}

interface EventSongType {
  type: string;
  label: string;
  song?: Song;
}

interface EventSongTypeManagerProps {
  eventSongTypes: EventSongType[];
  availableSongs: Song[];
  onSongSelect: (type: string, song: Song) => void;
  onSongRemove: (type: string) => void;
  onSongCreate: (type: string, name: string) => Promise<void>;
  disabled?: boolean;
}

export const EventSongTypeManager = ({
  eventSongTypes,
  availableSongs,
  onSongSelect,
  onSongRemove,
  onSongCreate,
  disabled = false,
}: EventSongTypeManagerProps) => {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newSongName, setNewSongName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const openSearchDialog = (type: string) => {
    setSelectedType(type);
    setSearchQuery('');
  };

  const closeSearchDialog = () => {
    setSelectedType(null);
    setSearchQuery('');
  };

  const openCreateDialog = (type: string) => {
    setSelectedType(type);
    setShowCreateDialog(true);
    setNewSongName('');
  };

  const closeCreateDialog = () => {
    setSelectedType(null);
    setShowCreateDialog(false);
    setNewSongName('');
  };

  const handleSongSelect = (song: Song) => {
    if (selectedType) {
      onSongSelect(selectedType, song);
      closeSearchDialog();
    }
  };

  const handleCreateSong = async () => {
    if (!selectedType) return;

    try {
      songSchema.parse({ name: newSongName });
      setIsCreating(true);
      await onSongCreate(selectedType, newSongName);
      closeCreateDialog();
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const filteredSongs = availableSongs.filter((song) =>
    song.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <Label>Músicas da Missa</Label>
      <div className="space-y-3">
        {eventSongTypes.map((item) => (
          <Card key={item.type} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{item.label}</p>
                {item.song && (
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {item.song.name}
                    </Badge>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {item.song ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onSongRemove(item.type)}
                    disabled={disabled}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openSearchDialog(item.type)}
                      disabled={disabled}
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openCreateDialog(item.type)}
                      disabled={disabled}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Dialog de busca de música */}
      <Dialog open={!!selectedType && !showCreateDialog} onOpenChange={closeSearchDialog}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Buscar Música</DialogTitle>
            <DialogDescription>
              Selecione uma música existente para{' '}
              {eventSongTypes.find((t) => t.type === selectedType)?.label}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar música..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredSongs.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  Nenhuma música encontrada
                </p>
              ) : (
                filteredSongs.map((song) => (
                  <Card
                    key={song.id}
                    className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSongSelect(song)}
                  >
                    <p className="font-medium">{song.name}</p>
                  </Card>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de criar música */}
      <Dialog open={showCreateDialog} onOpenChange={() => closeCreateDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Nova Música</DialogTitle>
            <DialogDescription>
              Criar uma nova música para{' '}
              {eventSongTypes.find((t) => t.type === selectedType)?.label}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-song-name">Nome da Música *</Label>
              <Input
                id="new-song-name"
                placeholder="Nome da música"
                value={newSongName}
                onChange={(e) => setNewSongName(e.target.value)}
                disabled={isCreating}
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closeCreateDialog}
                disabled={isCreating}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCreateSong}
                disabled={isCreating}
                className="gradient-primary shadow-glow"
              >
                {isCreating ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                ) : (
                  'Criar Música'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
