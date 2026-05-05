import { useState, useRef, useEffect } from "react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, parse, isValid } from "date-fns";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DatePickerProps {
  value: string;
  onChange: (date: string) => void;
  label?: string;
}

export function DatePicker({ value, onChange, label }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [inputValue, setInputValue] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    const parsed = parse(val, 'yyyy-MM-dd', new Date());
    if (isValid(parsed)) {
      onChange(format(parsed, 'yyyy-MM-dd'));
      setCurrentMonth(parsed);
    }
  };

  const onDateClick = (day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    onChange(dateStr);
    setInputValue(dateStr);
    setIsOpen(false);
  };

  const renderHeader = () => (
    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-50">
      <button 
        type="button" 
        onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
        className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="text-sm font-bold text-slate-700">
        {format(currentMonth, 'MMMM yyyy')}
      </span>
      <button 
        type="button" 
        onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
        className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-2 px-2">
        {days.map(day => (
          <div key={day} className="text-[10px] font-black text-slate-300 uppercase text-center py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;
    let formattedDate = "";

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, 'd');
        const cloneDay = day;
        const isCurrentMonth = isSameMonth(day, monthStart);
        const isSelected = isSameDay(day, parse(value, 'yyyy-MM-dd', new Date()));
        const isTodayFormatted = isSameDay(day, new Date());

        days.push(
          <div
            key={day.toString()}
            className={`cursor-pointer h-9 w-9 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
              !isCurrentMonth ? 'text-slate-200' : isSelected ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20 scale-105' : 'text-slate-600 hover:bg-slate-50'
            } ${isTodayFormatted && !isSelected ? 'border border-brand-primary/30 text-brand-primary' : ''}`}
            onClick={() => onDateClick(cloneDay)}
          >
            {formattedDate}
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7 gap-1 px-2" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return <div className="pb-3">{rows}</div>;
  };

  return (
    <div className="space-y-2 text-left relative" ref={containerRef}>
      {label && <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">{label}</label>}
      <div className="relative group">
        <input 
          type="text" 
          placeholder="YYYY-MM-DD"
          className="w-full h-14 rounded-2xl border border-slate-100 bg-slate-50/50 px-5 text-sm font-semibold focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all focus:outline-none pr-12"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
        />
        <button 
          type="button" 
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-brand-primary transition-colors"
        >
          <CalendarIcon className="w-5 h-5" />
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute z-[60] mt-2 w-[300px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
          >
            {renderHeader()}
            {renderDays()}
            {renderCells()}
            <div className="p-3 border-t border-slate-50 bg-slate-50/30">
              <button 
                type="button"
                onClick={() => onDateClick(new Date())}
                className="w-full py-2.5 text-[10px] font-black text-brand-primary uppercase tracking-widest hover:bg-white rounded-xl transition-all"
              >
                Go to Today
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
