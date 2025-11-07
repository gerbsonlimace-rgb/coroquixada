import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Library } from 'lucide-react';

export function BottomNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const isEventsActive = location.pathname.startsWith('/events');
  const isSongsActive = location.pathname.startsWith('/songs');

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#282828] bg-[#000000]">
      <div className="flex items-center justify-around py-3">
        <button 
          onClick={() => navigate('/events')}
          className={`flex flex-col items-center gap-1 ${isEventsActive ? 'text-white' : 'text-[#a7a7a7]'}`}
        >
          <Home className="h-6 w-6" />
          <span className="text-xs">Eventos</span>
        </button>

        <button 
          onClick={() => navigate('/songs')}
          className={`flex flex-col items-center gap-1 ${isSongsActive ? 'text-white' : 'text-[#a7a7a7]'}`}
        >
          <Library className="h-6 w-6" />
          <span className="text-xs">Biblioteca</span>
        </button>
      </div>
    </div>
  );
}
