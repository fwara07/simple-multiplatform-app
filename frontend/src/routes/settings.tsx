import { simulatePushNotification, triggerServerPush } from '@/lib/api';
import { createFileRoute } from '@tanstack/react-router';
import { usePush } from '@/hooks/usePush';
import { isElectron } from '@/lib/platform';
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  Stack,
  Chip,
  Alert,
} from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import NotificationsOffIcon from '@mui/icons-material/NotificationsOff';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const { status, loading, subscribe, unsubscribe } = usePush();

  const statusColor =
    status === 'subscribed'
      ? 'success'
      : status === 'denied'
      ? 'error'
      : status === 'unsupported'
      ? 'default'
      : 'warning';

  return (
    <Stack spacing={3}>
      <Card>
        <CardHeader
          title="Notifications"
          subheader={
            isElectron
              ? 'Running in Electron — desktop notifications always active.'
              : `Status: ${status}`
          }
          action={
            !isElectron && (
              <Chip
                label={status}
                color={statusColor}
                icon={
                  status === 'subscribed' ? (
                    <NotificationsActiveIcon />
                  ) : (
                    <NotificationsOffIcon />
                  )
                }
              />
            )
          }
        />
        <CardContent>
          {isElectron ? (
            <Stack spacing={2}>
              <Typography>
                Desktop notifications are always on for this app.
              </Typography>
              {import.meta.env.DEV && (
                <Button
                  variant="outlined"
                  onClick={() =>
                    triggerServerPush({
                      title: 'Test Notification',
                      body: 'This is a real push from the server.',
                      url: '/users',
                    })
                  }
                >
                  Simulate server push (dev only)
                </Button>
              )}
            </Stack>
          ) : (
            <Stack spacing={2}>
              {status === 'unsupported' && (
                <Alert severity="info">
                  Push notifications are not supported in this browser.
                </Alert>
              )}

              {status === 'denied' && (
                <Alert severity="warning">
                  You have blocked notifications. Re-enable them in your
                  browser settings to continue.
                </Alert>
              )}

              {status === 'unsubscribed' && (
                <Button
                  variant="contained"
                  onClick={subscribe}
                  disabled={loading}
                >
                  {loading ? 'Enabling…' : 'Enable notifications'}
                </Button>
              )}

              {status === 'subscribed' && (
                <Stack spacing={2}>
                  <Alert severity="success">
                    You are receiving notifications.
                  </Alert>
                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={unsubscribe}
                      disabled={loading}
                    >
                      {loading ? 'Disabling…' : 'Disable notifications'}
                    </Button>
                    {import.meta.env.DEV && (
                      <Button
                        variant="outlined"
                        onClick={() =>
                          simulatePushNotification({
                            title: 'Test Notification',
                            body: 'This is a simulated push from the server.',
                            url: '/users',
                          })
                        }
                      >
                        Simulate local push (dev only)
                      </Button>
                    )}
                  </Stack>
                </Stack>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
