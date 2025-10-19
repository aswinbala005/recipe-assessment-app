import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Import components from MUI
import { 
  Container, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Paper, CircularProgress, Typography, TablePagination, Rating,
  Drawer, Box, IconButton, List, ListItem, ListItemText, Divider,
  TextField, Grid, Button,
  createTheme, ThemeProvider, CssBaseline, AppBar, Toolbar, Fade 
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { amber } from '@mui/material/colors';

const API_BASE_URL = 'http://127.0.0.1:8000';

const theme = createTheme({
  palette: {
    primary: {
      main: amber[700],
    },
    background: {
      default: '#f4f6f8'
    }
  },
});

function App() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [filters, setFilters] = useState({
    title: '', cuisine: '', rating: '', total_time: '', calories: ''
  });
  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedFilters(filters), 500);
    return () => clearTimeout(handler);
  }, [filters]);

  useEffect(() => {
    const fetchRecipes = async () => {
      setLoading(true);
      setError(null);
      const activeFilters = Object.fromEntries(
        Object.entries(debouncedFilters).filter(([_, value]) => value.trim() !== '')
      );
      const isSearching = Object.keys(activeFilters).length > 0;
      const endpoint = isSearching ? '/api/recipes/search' : '/api/recipes';
      const params = isSearching ? activeFilters : { page: page + 1, limit: rowsPerPage };

      try {
        const response = await axios.get(`${API_BASE_URL}${endpoint}`, { params });
        const responseData = response.data.data || [];
        setRecipes(responseData);
        setTotalRecipes(isSearching ? responseData.length : response.data.total);
        if (isSearching) setPage(0);
      } catch (err) {
        setError('Failed to fetch recipes. Check console for details.');
        console.error(err);
      }
      setLoading(false);
    };
    fetchRecipes();
  }, [rowsPerPage, debouncedFilters]);

  useEffect(() => {
    const isSearching = Object.values(debouncedFilters).some(val => val.trim() !== '');
    if (isSearching) return;

    const fetchPageData = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/recipes`, {
                params: { page: page + 1, limit: rowsPerPage }
            });
            setRecipes(response.data.data);
            setTotalRecipes(response.data.total);
        } catch (err) { setError('Failed to fetch recipes.'); }
        setLoading(false);
    };
    
    if (page > 0 || (page === 0 && recipes.length === 0)) {
        fetchPageData();
    }
  }, [page]);

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  const handleRowClick = (recipe) => {
    setSelectedRecipe(recipe);
    setIsDrawerOpen(true);
  };
  const handleDrawerClose = () => setIsDrawerOpen(false);
  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };
  const handleClearFilters = () => {
    setFilters({ title: '', cuisine: '', rating: '', total_time: '', calories: '' });
  };

  const isSearching = Object.values(debouncedFilters).some(val => val.trim() !== '');
  const recipesToDisplay = isSearching
    ? recipes.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
    : recipes;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div">
            Recipe Collection
          </Typography>
        </Toolbar>
      </AppBar>

      <Container style={{ marginTop: '2rem', marginBottom: '2rem' }}>
        <Paper sx={{ padding: 2, marginBottom: 2, boxShadow: 3, borderRadius: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={4}><TextField label="Search by Title" name="title" value={filters.title} onChange={handleFilterChange} variant="outlined" size="small" fullWidth /></Grid>
            <Grid item xs={12} sm={6} md={2}><TextField label="Cuisine" name="cuisine" value={filters.cuisine} onChange={handleFilterChange} variant="outlined" size="small" fullWidth /></Grid>
            <Grid item xs={12} sm={6} md={2}><TextField label="Rating (e.g., >=4.5)" name="rating" value={filters.rating} onChange={handleFilterChange} variant="outlined" size="small" fullWidth /></Grid>
            <Grid item xs={12} sm={6} md={2}><TextField label="Total Time (e.g., <=60)" name="total_time" value={filters.total_time} onChange={handleFilterChange} variant="outlined" size="small" fullWidth /></Grid>
            <Grid item xs={12} sm={6} md={2}><TextField label="Calories (e.g., <500)" name="calories" value={filters.calories} onChange={handleFilterChange} variant="outlined" size="small" fullWidth /></Grid>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}><Button variant="outlined" onClick={handleClearFilters}>Clear Filters</Button></Grid>
          </Grid>
        </Paper>

        <Fade in={loading} timeout={300} unmountOnExit>
          <Box sx={{ display: 'flex', justifyContent: 'center', margin: 2 }}><CircularProgress /></Box>
        </Fade>
        {error && <Typography color="error" sx={{ textAlign: 'center', margin: 2 }}>{error}</Typography>}
        
        <Fade in={!loading && !error} timeout={500}>
          <Paper sx={{ boxShadow: 3, borderRadius: 2, overflow: 'hidden' }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Title</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Cuisine</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Rating</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Total Time (min)</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Serves</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recipesToDisplay.map((recipe) => (
                    <TableRow 
                      key={recipe.id} 
                      onClick={() => handleRowClick(recipe)}
                      sx={{ 
                        cursor: 'pointer',
                        transition: 'background-color 0.2s ease-in-out',
                        '&:hover': { backgroundColor: 'action.hover' }
                      }}
                    >
                      <TableCell>{recipe.title}</TableCell>
                      <TableCell>{recipe.cuisine}</TableCell>
                      <TableCell><Rating value={recipe.rating} precision={0.1} readOnly /></TableCell>
                      <TableCell>{recipe.total_time}</TableCell>
                      <TableCell>{recipe.serves}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[10, 15, 25, 50]}
              component="div"
              count={totalRecipes}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </Paper>
        </Fade>
      </Container> {/* <-- THIS IS THE CORRECT CLOSING TAG */}

      <Drawer anchor="right" open={isDrawerOpen} onClose={handleDrawerClose}>
        <Box sx={{ width: 400, padding: '1rem' }} role="presentation">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5">{selectedRecipe?.title}</Typography>
            <IconButton onClick={handleDrawerClose}><CloseIcon /></IconButton>
          </Box>
          <Typography variant="subtitle1" color="text.secondary" gutterBottom>{selectedRecipe?.cuisine}</Typography>
          <Divider sx={{ marginY: '1rem' }} />
          <Typography variant="body1" paragraph><strong>Description:</strong> {selectedRecipe?.description}</Typography>
          <Typography variant="body1" paragraph><strong>Total Time:</strong> {selectedRecipe?.total_time} minutes</Typography>
          <Typography variant="body1" paragraph><strong>Prep Time:</strong> {selectedRecipe?.prep_time} minutes</Typography>
          <Typography variant="body1" paragraph><strong>Cook Time:</strong> {selectedRecipe?.cook_time} minutes</Typography>
          <Divider sx={{ marginY: '1rem' }} />
          <Typography variant="h6" gutterBottom>Nutrition</Typography>
          {selectedRecipe?.nutrients && (
            <List dense>
              {Object.entries(selectedRecipe.nutrients).map(([key, value]) => (
                <ListItem key={key} disablePadding>
                  <ListItemText primary={key.replace(/([A-Z])/g, ' $1').trim()} secondary={value} />
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Drawer>
    </ThemeProvider>
  );
}

export default App;