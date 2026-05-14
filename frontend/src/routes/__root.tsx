import * as React from 'react';
import {
  Link,
  Outlet,
  createRootRouteWithContext,
  useLocation,
} from '@tanstack/react-router';
import { RouterContext } from '@/types/router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { useEffect, useState } from 'react';
import { userKeys } from '@/lib/queryKeys';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { connectClientWS, disconnectWS } from '@/lib/ws';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { getUsers } from '@/lib/api';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  MenuItem,
  Menu,
  Container,
  ListItemText,
  Stack,
  Divider,
  Chip,
} from '@mui/material';

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

function RootLayout() {
  const qc = useQueryClient();
  const location = useLocation();
  const { data: currentUser, currentUserId, setCurrentUser } = useCurrentUser();
  const { data: usersList } = useQuery({
    queryKey: userKeys.lists(),
    queryFn: getUsers,
  });

  // Service worker push handler (browser only)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'PUSH_RECEIVED') {
        void qc.invalidateQueries({ queryKey: userKeys.all });
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () =>
      navigator.serviceWorker.removeEventListener('message', handler);
  }, [qc]);

  // Electron-forwarded notification → show via browser Notification API
  useEffect(() => {
    if (!window.api) return;
    const off = window.api.onNotification((payload) => {
      new Notification(payload.title, {
        body: payload.body,
        icon: '/icons/logo.png',
      });
    });
    return off;
  }, []);

  // WebSocket connection + auto-invalidation
  useEffect(() => {
    connectClientWS(currentUserId, qc);
    return () => disconnectWS();
  }, [currentUserId, qc]);

  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const isAdmin = currentUser?.role === 'admin';

  const navLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/me', label: 'My Profile' },
    ...(isAdmin
      ? ([
          { to: '/admin/users', label: 'Users' },
          { to: '/admin/courses', label: 'Courses' },
        ] as const)
      : []),
    { to: '/settings', label: 'Settings' },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ mr: 4 }}>
            Driving School
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexGrow: 1 }}>
            {navLinks.map((l) => (
              <Button
                key={l.to}
                component={Link}
                to={l.to}
                color="inherit"
                sx={{
                  bgcolor:
                    location.pathname === l.to
                      ? 'rgba(255,255,255,0.15)'
                      : 'transparent',
                }}
              >
                {l.label}
              </Button>
            ))}
          </Stack>
          <Button
            color="inherit"
            onClick={(e) => setAnchor(e.currentTarget)}
            startIcon={
              <Avatar sx={{ width: 28, height: 28, fontSize: '0.85rem' }}>
                {currentUser?.name?.[0] ?? '?'}
              </Avatar>
            }
          >
            {currentUser?.name ?? 'Loading…'}
            {currentUser && (
              <Chip
                label={currentUser.role}
                size="small"
                sx={{ ml: 1, bgcolor: 'rgba(255,255,255,0.2)', color: 'inherit' }}
              />
            )}
          </Button>
          <Menu
            anchorEl={anchor}
            open={Boolean(anchor)}
            onClose={() => setAnchor(null)}
          >
            <MenuItem disabled>Switch user (dev)</MenuItem>
            <Divider />
            {usersList?.data.map((u) => (
              <MenuItem
                key={u.id}
                selected={u.id === currentUserId}
                onClick={() => {
                  setCurrentUser(u.id);
                  setAnchor(null);
                }}
              >
                <ListItemText
                  primary={u.name}
                  secondary={`${u.role} • ${u.email}`}
                />
              </MenuItem>
            ))}
          </Menu>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ flex: 1, py: 3 }}>
        <Outlet />
      </Container>

      <TanStackRouterDevtools />
    </Box>
  );
}
