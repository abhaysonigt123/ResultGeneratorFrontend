import { LogOut, Settings, User } from "lucide-react";

export default function Navbar({ user, onLogout }) {
  return (
    <nav className="flex items-center justify-between px-6 py-3 bg-[#d6e8a3] border-b-4 border-green-700 shadow-sm print:hidden">
      <h1 className="text-2xl font-semibold text-red-600">
        Result Generate Software
      </h1>

      <div className="flex items-center space-x-5 text-green-700 text-sm font-medium">
        <div className="flex items-center space-x-1 hover:text-green-900 transition cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold border border-green-400">
            {user?.name?.charAt(0).toUpperCase() || <User size={16} />}
          </div>
          <span className="hidden md:inline">{user?.name || 'User'}</span>
          <span className="text-xs absolute -bottom-3 right-0 bg-green-600 text-white px-1 rounded opacity-0 group-hover:opacity-100">
            {user?.role}
          </span>
        </div>

        <button 
          onClick={onLogout}
          className="flex items-center space-x-1 hover:text-red-600 transition cursor-pointer"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
}
