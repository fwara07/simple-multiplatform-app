import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { getUsers, getCourses } from '@/lib/api';
import { userKeys, courseKeys } from '@/lib/queryKeys';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  Stack,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Avatar,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

export const Route = createFileRoute('/')({
  component: DashboardPage,
});

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={2}>
          <Avatar sx={{ bgcolor: color }}>{icon}</Avatar>
          <Stack>
            <Typography variant="h4">{value}</Typography>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

function DashboardPage() {
  const { data: currentUser } = useCurrentUser();
  const { data: users } = useQuery({
    queryKey: userKeys.lists(),
    queryFn: getUsers,
  });
  const { data: courses } = useQuery({
    queryKey: courseKeys.all,
    queryFn: getCourses,
  });

  const totalUsers = users?.data.length ?? 0;
  const totalCourses = courses?.data.length ?? 0;
  const upcoming = courses?.data.filter((c) => c.status === 'scheduled').length ?? 0;
  const completed = courses?.data.filter((c) => c.status === 'completed').length ?? 0;

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Stack
            direction="row"
            spacing={2}
          >
            <Stack>
              <Typography variant="h4">
                Welcome{currentUser ? `, ${currentUser.name}` : ''}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Driving school dashboard
              </Typography>
            </Stack>
            {currentUser && (
              <Chip label={currentUser.role} color="primary" />
            )}
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Users"
            value={totalUsers}
            icon={<PeopleIcon />}
            color="primary.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Total lessons"
            value={totalCourses}
            icon={<EventIcon />}
            color="secondary.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Upcoming"
            value={upcoming}
            icon={<HourglassEmptyIcon />}
            color="warning.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Completed"
            value={completed}
            icon={<DoneAllIcon />}
            color="success.main"
          />
        </Grid>
      </Grid>
    </Stack>
  );
}
