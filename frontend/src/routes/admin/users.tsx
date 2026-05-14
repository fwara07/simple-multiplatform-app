import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getUsers, updateUser, deleteUser, triggerServerPush } from "@/lib/api";
import { userKeys } from "@/lib/queryKeys";
import {
  Card,
  CardHeader,
  CardContent,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Button,
  Stack,
  Chip,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tooltip,
  Typography,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import NotificationsIcon from "@mui/icons-material/Notifications";
import PrintIcon from "@mui/icons-material/Print";
import type { User } from "@/types";
import { useNotification } from "@/hooks/useNotifications";
import { useCurrentUserId } from "@/hooks/useCurrentUser";
import { isElectron } from "@/lib/platform";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const qc = useQueryClient();
  const { notify } = useNotification();
  const { data, isLoading } = useQuery({
    queryKey: userKeys.lists(),
    queryFn: getUsers,
  });

  const [editUser, setEditUser] = useState<User | null>(null);
  const [draft, setDraft] = useState<Partial<User>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { id: currentUserId } = useCurrentUserId();

  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; patch: Partial<User> }) =>
      updateUser(vars.id, vars.patch),
    onSuccess: () => {
      setEditUser(null);
      void qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      setDeleteId(null);
      void qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });

  const sendNotif = async (user: User) => {
    try {
      await triggerServerPush({
        title: "Hello from admin",
        body: `Test notification for ${user.name}`,
        userId: user.id,
      });
      notify({
        title: "Notification sent",
        body: `Delivered to ${user.name}`,
        icon: "/icons/success.png",
        tag: "admin-send",
        requireInteraction: false,
      });
    } catch (err) {
      notify({
        title: "Send failed",
        body: err instanceof Error ? err.message : "Unknown error",
        icon: "/icons/error.png",
        tag: "admin-send",
        requireInteraction: false,
      });
    }
  };

  const sendPrint = async (user: User) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/print/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.id,
            url: `${window.location.origin}/me`,
            copies: 1,
          }),
        },
      );
      if (!res.ok) {
        throw new Error(`${res.status}: ${await res.text()}`);
      }
      notify({
        title: "Print sent",
        body: `Job dispatched to ${user.name}'s desktop`,
        icon: "/icons/success.png",
        tag: "admin-print",
        requireInteraction: false,
      });
    } catch (err) {
      notify({
        title: "Print failed",
        body: err instanceof Error ? err.message : "Unknown error",
        icon: "/icons/error.png",
        tag: "admin-print",
        requireInteraction: false,
      });
    }
  };

  const roleColor = (role: string) =>
    role === "admin" ? "primary" : role === "viewer" ? "default" : "success";

  return (
    <Card>
      <CardHeader
        title="Users"
        subheader="Edit any user. Changes invalidate all connected clients in real time."
      />
      <CardContent>
        {isLoading ? (
          <Skeleton variant="rectangular" height={300} />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Member since</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data?.data.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Chip
                      label={u.role}
                      color={roleColor(u.role)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setDraft({
                              name: u.name,
                              email: u.email,
                              role: u.role,
                            });
                            setEditUser(u);
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Send notification">
                        <IconButton size="small" onClick={() => sendNotif(u)}>
                          <NotificationsIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {isElectron && (
                        <Tooltip title="Send print job to their desktop">
                          <IconButton size="small" onClick={() => sendPrint(u)}>
                            <PrintIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip
                        title={
                          u.id === currentUserId
                            ? "You can't delete yourself"
                            : "Delete"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            color="error"
                            disabled={u.id === currentUserId}
                            onClick={() => setDeleteId(u.id)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog
        open={!!editUser}
        onClose={() => setEditUser(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Edit user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Name"
              value={draft.name ?? ""}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              fullWidth
            />
            <TextField
              label="Email"
              type="email"
              value={draft.email ?? ""}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={draft.role ?? "user"}
                label="Role"
                onChange={(e) =>
                  setDraft({ ...draft, role: e.target.value as User["role"] })
                }
              >
                <MenuItem value="admin">admin</MenuItem>
                <MenuItem value="user">user</MenuItem>
                <MenuItem value="viewer">viewer</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditUser(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={updateMutation.isPending || !editUser}
            onClick={() =>
              editUser &&
              updateMutation.mutate({ id: editUser.id, patch: draft })
            }
          >
            {updateMutation.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)}>
        <DialogTitle>Delete user?</DialogTitle>
        <DialogContent>
          <Typography>
            This is permanent (until the server restarts).
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => deleteId && deleteMutation.mutate(deleteId)}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
