import { useEffect, useState } from "react";
import {
  Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert,
} from "@mui/material";
import {
  transactions as api,
  members as membersApi,
  categories as categoriesApi,
} from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatAmount } from "../utils/format";

const empty = { memberId: "", categoryId: "", amount: "", date: "", description: "" };

export default function TransactionsPage() {
  const [rows, setRows] = useState([]);
  const [members, setMembers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.list().then(setRows).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    membersApi.list().then(setMembers);
    categoriesApi.list().then(setCategories);
  }, []);

  const openCreate = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (row) => {
    setForm({
      memberId: row.memberId,
      categoryId: row.categoryId,
      amount: row.amount,
      date: row.date.slice(0, 10),
      description: row.description || "",
    });
    setEditId(row.id);
    setOpen(true);
  };

  const save = async () => {
    try {
      const payload = {
        memberId: Number(form.memberId),
        categoryId: Number(form.categoryId),
        amount: Number(form.amount),
        date: form.date || undefined,
        description: form.description,
      };
      if (editId) await api.update(editId, payload);
      else await api.create(payload);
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
        <Typography variant="h4" sx={{ flex: 1, mr: 3 }}>Transactions</Typography>
        <Button variant="contained" onClick={openCreate}>Add transaction</Button>
      </Stack>
      {error && (
        <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Member</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.date.slice(0, 10)}</TableCell>
              <TableCell>{r.member?.name}</TableCell>
              <TableCell>{r.category?.name}</TableCell>
              <TableCell>{r.category?.type}</TableCell>
              <TableCell align="right">{formatAmount(r.amount)}</TableCell>
              <TableCell align="right">
                <Button onClick={() => openEdit(r)}>Edit</Button>
                <Button color="error" onClick={() => setDeleteId(r.id)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth>
        <DialogTitle>{editId ? "Edit transaction" : "Add transaction"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              select
              label="Member"
              value={form.memberId}
              onChange={(e) => setForm({ ...form, memberId: e.target.value })}
            >
              {members.map((m) => (
                <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Category"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Amount"
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
            <TextField
              label="Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this transaction?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
