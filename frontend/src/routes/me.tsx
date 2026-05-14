import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentUserId } from "@/hooks/useCurrentUser";
import { getUserById, getCoursesForUser, updateUser } from "@/lib/api";
import { userKeys, courseKeys } from "@/lib/queryKeys";
import { usePrintElement } from "@/hooks/usePrint";
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Stack,
  TextField,
  Button,
  Chip,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  Skeleton,
  IconButton,
  Tooltip,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import EditIcon from "@mui/icons-material/Edit";
import { useNotification } from "@/hooks/useNotifications";
import { isElectron } from "@/lib/platform";

export const Route = createFileRoute("/me")({
  component: MeRoute,
});

function MeRoute() {
  const qc = useQueryClient();
  const { notify } = useNotification();

  const { id: currentUserId } = useCurrentUserId();

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: userKeys.detail(currentUserId),
    queryFn: () => getUserById(currentUserId),
  });

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: courseKeys.byUser(currentUserId),
    queryFn: () => getCoursesForUser(currentUserId),
  });

  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");

  const updateMutation = useMutation({
    mutationFn: (email: string) => updateUser(currentUserId, { email }),
    onSuccess: (updatedUser) => {
      console.log("mutation succeeded, calling notify");
      setEmailDialogOpen(false);
      void qc.invalidateQueries({ queryKey: userKeys.all });
      notify({
        title: "Email updated",
        body: `Your email is now ${updatedUser.email}`,
        icon: "/icons/success.png",
        tag: "email-update",
        requireInteraction: false,
      });
    },
  });

  const printRef = useRef<HTMLDivElement>(null);
  const { printElement } = usePrintElement({ documentTitle: "My Profile" });

  if (userLoading) return <Skeleton variant="rectangular" height={300} />;
  if (!user) return <Typography>User not found.</Typography>;

  const list = courses?.data ?? [];
  const upcoming = list
    .filter((c) => c.status === "scheduled")
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );
  const past = list
    .filter((c) => c.status !== "scheduled")
    .sort(
      (a, b) =>
        new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
    );

  const statusColor = (s: string) =>
    s === "scheduled"
      ? "primary"
      : s === "completed"
        ? "success"
        : ("default" as const);

  return (
    <Stack spacing={3}>
      <Card>
        <CardHeader
          avatar={
            <Avatar sx={{ width: 56, height: 56 }}>{user.name[0]}</Avatar>
          }
          title={<Typography variant="h5">{user.name}</Typography>}
          subheader={`${user.role} • Member since ${new Date(
            user.createdAt,
          ).toLocaleDateString()}`}
          action={
            <Stack direction="row" spacing={0.5}>
              <Tooltip title="Print my file (opens print dialog)">
                <Button
                  startIcon={<PrintIcon />}
                  onClick={() => printElement(printRef.current)}
                  size="small"
                >
                  Print my file
                </Button>
              </Tooltip>
              {isElectron && (
                <Tooltip title="Send print job directly to my desktop's default printer">
                  <Button
                    startIcon={<PrintOutlinedIcon />}
                    size="small"
                    onClick={async () => {
                      await fetch(
                        `${import.meta.env.VITE_API_URL}/api/print/send`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            userId: currentUserId,
                            url: `${window.location.origin}/me`,
                            copies: 1,
                          }),
                        },
                      );
                    }}
                  >
                    Print silently
                  </Button>
                </Tooltip>
              )}
            </Stack>
          }
        />
        <CardContent>
          <div ref={printRef}>
            <Stack spacing={1}>
              <Stack direction="row" spacing={1}>
                <Typography variant="body1">
                  <strong>Email:</strong> {user.email}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => {
                    setEmailDraft(user.email);
                    setEmailDialogOpen(true);
                  }}
                  title="Edit email"
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                User ID: {user.id}
              </Typography>
            </Stack>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Upcoming lessons" />
        <CardContent>
          {coursesLoading ? (
            <Skeleton variant="rectangular" height={120} />
          ) : upcoming.length === 0 ? (
            <Typography color="text.secondary">No upcoming lessons.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>Instructor</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {upcoming.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      {new Date(c.scheduledAt).toLocaleString()}
                    </TableCell>
                    <TableCell>{c.durationMinutes} min</TableCell>
                    <TableCell>{c.instructorName}</TableCell>
                    <TableCell>{c.vehicle}</TableCell>
                    <TableCell>{c.notes ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Past lessons" />
        <CardContent>
          {past.length === 0 ? (
            <Typography color="text.secondary">No past lessons.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Instructor</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {past.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      {new Date(c.scheduledAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={c.status}
                        color={statusColor(c.status)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{c.instructorName}</TableCell>
                    <TableCell>{c.notes ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={emailDialogOpen}
        onClose={() => setEmailDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Update email</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Email"
            type="email"
            fullWidth
            value={emailDraft}
            onChange={(e) => setEmailDraft(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmailDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={updateMutation.isPending || !emailDraft}
            onClick={() => updateMutation.mutate(emailDraft)}
          >
            {updateMutation.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
