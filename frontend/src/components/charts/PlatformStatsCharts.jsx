import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

export function CategoryDistributionChart({ dataPoints = [] }) {
  const { isDark } = useTheme();
  const data = {
    labels: dataPoints.map((d) => d.name),
    datasets: [
      {
        label: 'Courses',
        data: dataPoints.map((d) => d.count),
        backgroundColor: ['#2563eb', '#7c3aed', '#3b82f6', '#8b5cf6', '#1d4ed8', '#6d28d9'],
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b', font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, color: isDark ? '#94a3b8' : '#64748b' },
        grid: { color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)' },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Bar data={data} options={options} />
    </div>
  );
}

export function RoleBreakdownChart({ breakdown = { students: 0, instructors: 0, admins: 0 } }) {
  const { isDark } = useTheme();
  const data = {
    labels: ['Students', 'Instructors', 'Admins'],
    datasets: [
      {
        data: [breakdown.students, breakdown.instructors, breakdown.admins],
        backgroundColor: ['#2563eb', '#7c3aed', '#0ea5e9'],
        borderWidth: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: isDark ? '#cbd5e1' : '#334155', boxWidth: 12, padding: 14 },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Doughnut data={data} options={options} />
    </div>
  );
}

export function MonthlyEnrollmentChart({ trends = [] }) {
  const { isDark } = useTheme();
  const data = {
    labels: trends.map((t) => t.label),
    datasets: [
      {
        label: 'Enrollments',
        data: trends.map((t) => t.enrollments),
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37,99,235,0.15)',
        fill: true,
        tension: 0.35,
      },
      {
        label: 'Completions',
        data: trends.map((t) => t.completions),
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124,58,237,0.15)',
        fill: true,
        tension: 0.35,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: isDark ? '#cbd5e1' : '#334155', boxWidth: 12 },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: isDark ? '#94a3b8' : '#64748b' } },
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, color: isDark ? '#94a3b8' : '#64748b' },
        grid: { color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)' },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Line data={data} options={options} />
    </div>
  );
}
