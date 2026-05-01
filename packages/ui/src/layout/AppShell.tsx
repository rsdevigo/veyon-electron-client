import MenuIcon from '@mui/icons-material/Menu';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import MonitorOutlinedIcon from '@mui/icons-material/MonitorOutlined';
import MouseOutlinedIcon from '@mui/icons-material/MouseOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useTheme, useMediaQuery } from '@mui/material';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

import { APP_ROUTE_PATHS } from '@veyon/shared';

const DRAWER_WIDTH = 264;

const NAV_ITEMS: readonly {
  readonly path: string;
  readonly label: string;
  readonly icon: ReactNode;
}[] = [
  { path: APP_ROUTE_PATHS.dashboard, label: 'Dashboard', icon: <DashboardOutlinedIcon /> },
  { path: APP_ROUTE_PATHS.connection, label: 'Ligação', icon: <LinkOutlinedIcon /> },
  { path: APP_ROUTE_PATHS.monitoring, label: 'Monitorização', icon: <MonitorOutlinedIcon /> },
  { path: APP_ROUTE_PATHS.remoteControl, label: 'Controlo remoto', icon: <MouseOutlinedIcon /> },
  { path: APP_ROUTE_PATHS.actions, label: 'Ações', icon: <TerminalOutlinedIcon /> },
  { path: APP_ROUTE_PATHS.settings, label: 'Definições', icon: <SettingsOutlinedIcon /> },
];

function routeTitle(pathname: string): string {
  const match = NAV_ITEMS.find((item) => item.path === pathname);
  if (match) return match.label;
  if (pathname.startsWith(APP_ROUTE_PATHS.settingsApiServers)) return 'Servidores API';
  if (pathname.startsWith(APP_ROUTE_PATHS.settingsPrivateKeys)) return 'Chaves privadas';
  if (pathname.startsWith(APP_ROUTE_PATHS.settings)) return 'Definições';
  return 'Veyon';
}

export function AppShell(): ReactElement {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const title = useMemo(() => routeTitle(location.pathname), [location.pathname]);

  const drawerContent = (
    <Box sx={{ overflow: 'auto' }}>
      <Toolbar sx={{ px: 2 }}>
        <Typography variant="subtitle1" fontWeight={700} noWrap>
          Veyon Client
        </Typography>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1, py: 1 }} disablePadding>
        {NAV_ITEMS.map(({ path, label, icon }) => (
          <ListItemButton
            key={path}
            component={NavLink}
            to={path}
            end={path === APP_ROUTE_PATHS.dashboard}
            onClick={() => setMobileOpen(false)}
            sx={{
              borderRadius: 1,
              mb: 0.5,
              '&.active': {
                bgcolor: 'action.selected',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{icon}</ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: theme.zIndex.drawer + 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Toolbar>
          {isMobile ? (
            <IconButton
              color="inherit"
              aria-label="abrir navegação"
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          ) : null}
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }} noWrap>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            —
          </Typography>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isMobile ? (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: DRAWER_WIDTH,
              },
            }}
          >
            {drawerContent}
          </Drawer>
        ) : (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: DRAWER_WIDTH,
              },
            }}
          >
            {drawerContent}
          </Drawer>
        )}
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minHeight: '100vh',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar />
        <Container maxWidth="xl" sx={{ py: 3 }}>
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
