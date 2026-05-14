import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCourses,
  getUsers,
  createCourse,
  updateCourse,
  deleteCourse,
} from "@/lib/api";
import { courseKeys, userKeys } from "@/lib/queryKeys";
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
import AddIcon from "@mui/icons-material/Add";
import PrintIcon from "@mui/icons-material/Print";
import type { Course } from "@/types";
import { isElectron } from "@/lib/platform";

export const Route = createFileRoute("/admin/courses")({
  component: AdminCoursesPage,
});

type DraftCourse = Partial<Omit<Course, "id">>;

function emptyDraft(): DraftCourse {
  return {
    userId: "",
    scheduledAt: new Date().toISOString().slice(0, 16),
    durationMinutes: 60,
    instructorName: "",
    vehicle: "",
    status: "scheduled",
    notes: "",
  };
}

function AdminCoursesPage() {
  const qc = useQueryClient();
  const { data: courses, isLoading } = useQuery({
    queryKey: courseKeys.all,
    queryFn: getCourses,
  });
  const { data: users } = useQuery({
    queryKey: userKeys.lists(),
    queryFn: getUsers,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftCourse>(emptyDraft());
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const userName = (id: string) =>
    users?.data.find((u) => u.id === id)?.name ?? id;

  const createMut = useMutation({
    mutationFn: (c: Omit<Course, "id">) => createCourse(c),
    onSuccess: () => {
      setDialogOpen(false);
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
  });
  const updateMut = useMutation({
    mutationFn: (vars: { id: string; patch: Partial<Course> }) =>
      updateCourse(vars.id, vars.patch),
    onSuccess: () => {
      setDialogOpen(false);
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteCourse(id),
    onSuccess: () => {
      setDeleteId(null);
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
  });

  const sendPrint = async (course: Course) => {
    await fetch(`${import.meta.env.VITE_API_URL}/api/print/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: course.userId,
        url: `${window.location.origin}/me`,
        copies: 1,
      }),
    });
  };

  const openNew = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setDialogOpen(true);
  };
  const openEdit = (c: Course) => {
    setEditingId(c.id);
    setDraft({
      userId: c.userId,
      scheduledAt: c.scheduledAt.slice(0, 16),
      durationMinutes: c.durationMinutes,
      instructorName: c.instructorName,
      vehicle: c.vehicle,
      status: c.status,
      notes: c.notes ?? "",
    });
    setDialogOpen(true);
  };

  const submit = () => {
    if (
      !draft.userId ||
      !draft.instructorName ||
      !draft.vehicle ||
      !draft.scheduledAt
    )
      return;
    const payload: Omit<Course, "id"> = {
      userId: draft.userId,
      scheduledAt: new Date(draft.scheduledAt).toISOString(),
      durationMinutes: draft.durationMinutes ?? 60,
      instructorName: draft.instructorName,
      vehicle: draft.vehicle,
      status: draft.status ?? "scheduled",
      ...(draft.notes ? { notes: draft.notes } : {}),
    };
    if (editingId) updateMut.mutate({ id: editingId, patch: payload });
    else createMut.mutate(payload);
  };

  const statusColor = (s: string) =>
    s === "scheduled" ? "primary" : s === "completed" ? "success" : "default";

  return (
    <Card>
      <CardHeader
        title="Courses"
        subheader="Every change broadcasts to that student's connected clients."
        action={
          <Button startIcon={<AddIcon />} variant="contained" onClick={openNew}>
            New lesson
          </Button>
        }
      />
      <CardContent>
        {isLoading ? (
          <Skeleton variant="rectangular" height={300} />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Student</TableCell>
                <TableCell>Instructor</TableCell>
                <TableCell>Vehicle</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {courses?.data.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell>
                    {new Date(c.scheduledAt).toLocaleString()}
                  </TableCell>
                  <TableCell>{userName(c.userId)}</TableCell>
                  <TableCell>{c.instructorName}</TableCell>
                  <TableCell>{c.vehicle}</TableCell>
                  <TableCell>
                    <Chip
                      label={c.status}
                      color={statusColor(c.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(c)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {isElectron && (
                        <Tooltip title="Send print to student's desktop">
                          <IconButton size="small" onClick={() => sendPrint(c)}>
                            <PrintIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteId(c.id)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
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
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{editingId ? "Edit lesson" : "New lesson"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormControl fullWidth>
              <InputLabel>Student</InputLabel>
              <Select
                value={draft.userId ?? ""}
                label="Student"
                onChange={(e) => setDraft({ ...draft, userId: e.target.value })}
              >
                {users?.data.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Date & time"
              type="datetime-local"
              value={draft.scheduledAt ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, scheduledAt: e.target.value })
              }
              fullWidth
            />
            <TextField
              label="Duration (minutes)"
              type="number"
              value={draft.durationMinutes ?? 60}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  durationMinutes: Number(e.target.value),
                })
              }
              fullWidth
            />
            <TextField
              label="Instructor name"
              value={draft.instructorName ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, instructorName: e.target.value })
              }
              fullWidth
            />
            <TextField
              label="Vehicle"
              value={draft.vehicle ?? ""}
              onChange={(e) => setDraft({ ...draft, vehicle: e.target.value })}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={draft.status ?? "scheduled"}
                label="Status"
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as Course["status"],
                  })
                }
              >
                <MenuItem value="scheduled">scheduled</MenuItem>
                <MenuItem value="completed">completed</MenuItem>
                <MenuItem value="cancelled">cancelled</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Notes (optional)"
              value={draft.notes ?? ""}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              fullWidth
              multiline
              rows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={createMut.isPending || updateMut.isPending}
            onClick={submit}
          >
            {createMut.isPending || updateMut.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)}>
        <DialogTitle>Delete lesson?</DialogTitle>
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
            onClick={() => deleteId && deleteMut.mutate(deleteId)}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
