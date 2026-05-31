import { AppBar, Toolbar, Typography, Button, Container, Box } from "@mui/material";
import { Link, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/members", label: "Members" },
  { to: "/categories", label: "Categories" },
  { to: "/transactions", label: "Transactions" },
  { to: "/settlement", label: "Settlement" },
  { to: "/report", label: "Report" },
];

export default function Layout() {
  return (
    <Box>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ mr: 3 }}>
            Family Budget
          </Typography>
          {links.map((l) => (
            <Button key={l.to} color="inherit" component={Link} to={l.to}>
              {l.label}
            </Button>
          ))}
        </Toolbar>
      </AppBar>
      <Container sx={{ mt: 4, mb: 8 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
