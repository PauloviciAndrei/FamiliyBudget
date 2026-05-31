import { useEffect, useState } from "react";
import {
  Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert,
} from "@mui/material";
import { categories as api } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";

const empty = { name: "", type: "EXPENSE" };

export default function CategoriesPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.list().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (row) => {
    setForm({ name: row.name, type: row.type });
    setEditId(row.id);
    setOpen(true);
  };

  const save = async () => {
    try {
      if (editId) await api.update(editId, form);
      else await api.create(form);
      setOpen(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.remove(deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <Stack direction="row" alignItems="center" mb={2} sx={{ width: "100%" }}>
        <Typography variant="h4" sx={{ flex: 1, mr: 3 }}>Categories</Typography>
        <Button variant="contained" onClick={openCreate}>Add category</Button>
      </Stack>
      {error && (
        <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.name}</TableCell>
              <TableCell>{r.type}</TableCell>
              <TableCell align="right">
                <Button onClick={() => openEdit(r)}>Edit</Button>
                <Button color="error" onClick={() => setDeleteId(r.id)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{editId ? "Edit category" : "Add category"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <TextField
              select
              label="Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <MenuItem value="INCOME">INCOME</MenuItem>
              <MenuItem value="EXPENSE">EXPENSE</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this category?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
