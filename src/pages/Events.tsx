import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InstallPWAButton } from '@/components/InstallPWAButton';
import { BottomNavigation } from '@/components/BottomNavigation';
import { Plus, Calendar, MapPin, LogOut, Music } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Event {
  id: string;
  name: string;
  date: string;
  location: string | null;
  notes: string | null;
  cover_image_url: string | null;
}

const Events = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (error: any) {
      toast.error('Erro ao carregar eventos');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-10 border-b border-border bg-background px-6 py-4">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between">
          <div className="flex items-center gap-3">
            <Music className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">Meus Eventos</h1>
          </div>
          <div className="flex items-center gap-2">
            <InstallPWAButton size="icon" showText={false} className="hidden md:flex" />
            {user && (
              <Button variant="ghost" size="icon" onClick={signOut}>
                <LogOut className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Banner de instalação - visível apenas em mobile */}
        <InstallPWAButton 
          variant="default" 
          size="lg" 
          className="md:hidden w-full mb-6"
          showText={true}
        />
        
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 rounded-full bg-primary/10 p-6">
              <Calendar className="h-12 w-12 text-primary" />
            </div>
            <h2 className="mb-2 text-2xl font-bold">Nenhum evento ainda</h2>
            <p className="mb-6 text-muted-foreground">
              Crie seu primeiro evento para começar
            </p>
            {user && (
              <Button
                onClick={() => navigate('/events/new')}
                className="rounded-full bg-primary px-6 py-6 text-base font-bold text-primary-foreground hover:scale-105 hover:bg-primary-hover"
              >
                <Plus className="mr-2 h-5 w-5" />
                Novo Evento
              </Button>
            )}
            {!user && (
              <Button
                onClick={() => navigate('/auth')}
                className="rounded-full bg-primary px-6 py-6 text-base font-bold text-primary-foreground hover:scale-105 hover:bg-primary-hover"
              >
                Fazer Login para Criar Eventos
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {events.map((event) => (
                <div
                  key={event.id}
                  onClick={() => navigate(`/events/${event.id}`)}
                  className="group cursor-pointer transition-all"
                >
                  <div className="gradient-card shadow-card relative mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-md">
                    {event.cover_image_url ? (
                      <img 
                        src={event.cover_image_url} 
                        alt={event.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Music className="h-12 w-12 text-white/80" />
                    )}
                    <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
                      {event.name}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {format(new Date(event.date), "dd 'de' MMMM, yyyy", { locale: ptBR })}
                    </p>
                  </div>
                 </div>
               ))}
            </div>
            {user && (
              <Button
                onClick={() => navigate('/events/new')}
                className="mt-8 rounded-full bg-primary px-6 py-6 text-base font-bold text-primary-foreground hover:scale-105 hover:bg-primary-hover"
              >
                <Plus className="mr-2 h-5 w-5" />
                Novo Evento
              </Button>
            )}
          </>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
};

export default Events;