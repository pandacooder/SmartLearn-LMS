import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

export default function LearningActivityChart({ activity = [] }) {
  const { isDark } = useTheme();
  const labels = activity.map((d) => d.label);
  const values = activity.map((d) => d.minutes);

  const data = {
    labels,
    datasets: [
      {
        label: 'Study Minutes',
        data: values,
        borderColor: '#2563eb',
        backgroundColor: isDark ? 'rgba(124, 58, 237, 0.25)' : 'rgba(37, 99, 235, 0.14)',
        pointBackgroundColor: '#7c3aed',
        pointBorderColor: '#ffffff',
        pointRadius: 4,
        tension: 0.35,
        fill: true,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#0f172a',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
      y: {
        beginAtZero: true,
        grid: { color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Line data={data} options={options} />
    </div>
  );
}
