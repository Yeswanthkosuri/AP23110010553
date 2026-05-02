import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  FormControl,
  InputLabel,
  List,
  ListItem,
  MenuItem,
  Paper,
  Select,
  ThemeProvider,
  Typography,
  createTheme,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import {
  Event as EventIcon,
  EmojiEvents as ResultIcon,
  FilterList as FilterIcon,
  Notifications as NotificationsIcon,
  Refresh as RefreshIcon,
  Work as PlacementIcon,
} from '@mui/icons-material';
import {
  fetchNotifications,
  type NotificationFilter,
} from './services/api';
import type { Notification, NotificationType } from './types';
import { logError, logInfo } from './utils/logger';
import { getPriorityNotifications } from './utils/priorityAlgorithm';

const VIEWED_NOTIFICATION_STORAGE_KEY = 'viewedNotificationIds';

const getTypeIcon = (type: NotificationType) => {
  switch (type) {
    case 'Event':
      return <EventIcon color="primary" />;
    case 'Result':
      return <ResultIcon color="secondary" />;
    case 'Placement':
      return <PlacementIcon color="success" />;
    default:
      return <NotificationsIcon />;
  }
};

const getStoredViewedIds = (): Set<string> => {
  const savedIds = localStorage.getItem(VIEWED_NOTIFICATION_STORAGE_KEY);

  if (!savedIds) {
    return new Set();
  }

  try {
    const parsedIds = JSON.parse(savedIds);
    return new Set(Array.isArray(parsedIds) ? parsedIds : []);
  } catch {
    void logError('state', 'Failed to parse viewed notification ids from local storage');
    return new Set();
  }
};

const theme = createTheme({
  palette: {
    primary: {
      main: '#6366f1',
    },
    secondary: {
      main: '#8b5cf6',
    },
    success: {
      main: '#10b981',
    },
    background: {
      default: '#f0f9ff',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [viewedIds, setViewedIds] = useState<Set<string>>(() => getStoredViewedIds());
  const [filterType, setFilterType] = useState<NotificationFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Ready');

  useEffect(() => {
    void logInfo('page', 'Notification page loaded');
  }, []);

  const loadNotifications = useCallback(async (activeFilter: NotificationFilter) => {
    setLoading(true);
    setError(null);
    setStatusMessage('Fetching notifications...');

    try {
      const data = await fetchNotifications(activeFilter);
      setNotifications(data);
      setStatusMessage(
        data.length === 0
          ? 'No notifications available for the selected filter.'
          : 'Notifications loaded successfully'
      );
    } catch (fetchError) {
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : 'Unable to load notifications right now.';

      setNotifications([]);
      setError(message);
      setStatusMessage('Failed to load notifications');
      await logError('page', `Notification fetch failed on page: ${message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadNotifications(filterType);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [filterType, loadNotifications]);

  const markAsViewed = (id: string) => {
    setViewedIds(prev => {
      const newSet = new Set(prev);
      newSet.add(id);
      localStorage.setItem(
        VIEWED_NOTIFICATION_STORAGE_KEY,
        JSON.stringify(Array.from(newSet))
      );
      return newSet;
    });
    void logInfo('component', `Notification clicked: ${id}`);
  };

  const priorityNotifications = useMemo(
    () => getPriorityNotifications(notifications, 10),
    [notifications]
  );

  const handleFilterChange = (event: SelectChangeEvent) => {
    const nextFilter = event.target.value as NotificationFilter;
    setFilterType(nextFilter);
    void logInfo('state', `Notification filter changed to ${nextFilter}`);
  };

  const handleRefresh = () => {
    void logInfo('component', 'Refresh button clicked');
    void loadNotifications(filterType);
  };

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !viewedIds.has(notification.id)).length,
    [notifications, viewedIds]
  );

  const renderNotificationList = (
    items: Notification[],
    emptyMessage: string
  ) => {
    if (loading) {
      return (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 8,
            gap: 2,
          }}
        >
          <CircularProgress size={48} sx={{ color: '#6366f1' }} />
          <Typography variant="body1" color="text.secondary">
            Loading notifications...
          </Typography>
        </Box>
      );
    }

    if (items.length === 0) {
      return (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          {emptyMessage}
        </Alert>
      );
    }

    return (
      <List sx={{ py: 0 }}>
        {items.map((notification, index) => (
          <ListItem
            key={notification.id}
            disablePadding
            sx={{
              mb: 2,
            }}
          >
            <Box
              onClick={() => markAsViewed(notification.id)}
              sx={{
                display: 'flex',
                width: '100%',
                gap: 2,
                p: 2,
                backgroundColor: viewedIds.has(notification.id)
                  ? 'transparent'
                  : 'rgba(99, 102, 241, 0.05)',
                borderRadius: 3,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: viewedIds.has(notification.id)
                  ? 'rgba(0,0,0,0.06)'
                  : 'rgba(99, 102, 241, 0.15)',
                transition: 'all 0.3s ease',
                animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`,
                '@keyframes fadeInUp': {
                  '0%': { opacity: 0, transform: 'translateY(20px)' },
                  '100%': { opacity: 1, transform: 'translateY(0)' },
                },
                '&:hover': {
                  backgroundColor: 'rgba(99, 102, 241, 0.08)',
                  borderColor: 'rgba(99, 102, 241, 0.25)',
                  transform: 'translateX(4px)',
                  boxShadow: '0 4px 20px rgba(99, 102, 241, 0.15)',
                },
              }}
            >
              <Avatar
                sx={{
                  background:
                    notification.type === 'Placement'
                      ? 'linear-gradient(45deg, #10b981, #059669)'
                      : notification.type === 'Result'
                        ? 'linear-gradient(45deg, #8b5cf6, #7c3aed)'
                        : 'linear-gradient(45deg, #6366f1, #4f46e5)',
                  flexShrink: 0,
                }}
              >
                {getTypeIcon(notification.type)}
              </Avatar>
              <Box sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: viewedIds.has(notification.id) ? 500 : 700,
                      color: viewedIds.has(notification.id) ? 'text.secondary' : 'text.primary',
                    }}
                  >
                    {notification.title}
                  </Typography>
                  {!viewedIds.has(notification.id) && (
                    <Chip
                      label="New"
                      size="small"
                      sx={{
                        background: 'linear-gradient(45deg, #ef4444, #dc2626)',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.7rem',
                      }}
                    />
                  )}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {notification.message}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={notification.type}
                    size="small"
                    sx={{
                      background:
                        notification.type === 'Placement'
                          ? 'linear-gradient(45deg, #d1fae5, #a7f3d0)'
                          : notification.type === 'Result'
                            ? 'linear-gradient(45deg, #ede9fe, #ddd6fe)'
                            : 'linear-gradient(45deg, #e0e7ff, #c7d2fe)',
                      color:
                        notification.type === 'Placement'
                          ? '#059669'
                          : notification.type === 'Result'
                            ? '#7c3aed'
                            : '#4f46e5',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                    }}
                  />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      alignSelf: 'center',
                      fontWeight: 500,
                    }}
                  >
                    {new Date(notification.timestamp).toLocaleString()}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </ListItem>
        ))}
      </List>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ 
        minHeight: '100vh', 
        background: 'linear-gradient(135deg, #e0f2fe 0%, #f0fdf4 50%, #faf5ff 100%)',
        py: 4
      }}>
        <Container maxWidth="lg">
          <Box sx={{ 
            textAlign: 'center', 
            mb: 4,
            animation: 'fadeInDown 0.6s ease-out',
            '@keyframes fadeInDown': {
              '0%': { opacity: 0, transform: 'translateY(-20px)' },
              '100%': { opacity: 1, transform: 'translateY(0)' }
            }
          }}>
            <Typography 
              variant="h3" 
              component="h1" 
              sx={{ 
                fontWeight: 800, 
                background: 'linear-gradient(45deg, #6366f1, #8b5cf6, #ec4899)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 1
              }}
            >
              Notification Center
            </Typography>
          </Box>

          <Paper 
            elevation={8} 
            sx={{ 
              p: 4, 
              borderRadius: 4,
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              animation: 'fadeInUp 0.6s ease-out',
              boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
              '@keyframes fadeInUp': {
                '0%': { opacity: 0, transform: 'translateY(20px)' },
                '100%': { opacity: 1, transform: 'translateY(0)' }
              }
            }}
          >
            <Box sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 4,
              flexWrap: 'wrap',
              gap: 2
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Badge badgeContent={unreadCount} color="error">
                  <Avatar sx={{ 
                    background: 'linear-gradient(45deg, #6366f1, #8b5cf6)',
                    width: 56,
                    height: 56
                  }}>
                    <NotificationsIcon sx={{ fontSize: 32 }} />
                  </Avatar>
                </Badge>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    Welcome Back
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {unreadCount} new notifications
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <RefreshIcon />}
                onClick={handleRefresh}
                disabled={loading}
                sx={{
                  borderRadius: 2,
                  px: 3,
                  py: 1.5,
                  background: 'linear-gradient(45deg, #6366f1, #8b5cf6)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #4f46e5, #7c3aed)',
                  },
                  boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)'
                }}
              >
                {loading ? 'Loading...' : 'Refresh'}
              </Button>
            </Box>

            <Box sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 4,
              flexWrap: 'wrap',
              gap: 2
            }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Notifications Overview
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Priority list shows the top 10 items by type and latest timestamp.
                </Typography>
              </Box>

              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel sx={{ fontWeight: 600 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <FilterIcon fontSize="small" />
                    Filter by Type
                  </Box>
                </InputLabel>
                <Select
                  value={filterType}
                  label="Filter by Type"
                  onChange={handleFilterChange}
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="all">All Types</MenuItem>
                  <MenuItem value="event">Event</MenuItem>
                  <MenuItem value="result">Result</MenuItem>
                  <MenuItem value="placement">Placement</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <Box sx={{ 
              padding: '10px 15px', 
              marginBottom: '20px', 
              borderRadius: '4px',
              backgroundColor: error ? '#ffebee' : '#e3f2fd',
              color: error ? '#c62828' : '#1565c0'
            }}>
              <strong>Status:</strong> {statusMessage}
            </Box>

            {error && (
              <Alert severity="error" sx={{ borderRadius: 3, mb: 3 }}>
                <strong>Error:</strong> {error}
              </Alert>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  xl: '1fr 1fr',
                },
                gap: 3,
              }}
            >
              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  borderRadius: 3,
                  borderColor: 'rgba(99, 102, 241, 0.12)',
                }}
              >
                <Box sx={{ mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Top 10 Priority Notifications
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Sorted by `placement &gt; result &gt; event`, then latest timestamp.
                  </Typography>
                </Box>
                {renderNotificationList(
                  priorityNotifications,
                  'No priority notifications are available right now.'
                )}
              </Paper>

              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  borderRadius: 3,
                  borderColor: 'rgba(99, 102, 241, 0.12)',
                }}
              >
                <Box sx={{ mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    All Notifications
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Filtered results are fetched directly from the API.
                  </Typography>
                </Box>
                {renderNotificationList(
                  notifications,
                  'No notifications match the current filter.'
                )}
              </Paper>
            </Box>
          </Paper>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
