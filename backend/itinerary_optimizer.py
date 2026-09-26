"""
Geographic Itinerary Optimization Module

Provides functions to:
1. Get place coordinates via geocoding
2. Calculate distances between places (Haversine formula)
3. Cluster nearby places for day-wise grouping
4. Optimize visiting order within each cluster
5. Generate day-by-day itinerary with travel tips
"""

import math
import requests
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass
import json

# ============================================================================
# DATA STRUCTURES
# ============================================================================

@dataclass
class Place:
    """Represents a travel destination with coordinates"""
    name: str
    lat: float
    lng: float
    description: str = ""
    estimated_cost: str = ""
    stay: str = ""
    
    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "lat": self.lat,
            "lng": self.lng,
            "description": self.description,
            "estimated_cost": self.estimated_cost,
            "stay": self.stay
        }


# ============================================================================
# COORDINATE FETCHING (Nominatim - Free, No API Key Required)
# ============================================================================

def get_coordinates(place_name: str, region: str = "") -> Optional[Tuple[float, float]]:
    """
    Fetch latitude and longitude for a place using Nominatim (OpenStreetMap).
    
    FREE alternative to Google Maps API - no API key required!
    
    Args:
        place_name (str): Name of the location
        region (str): Optional region/state for better accuracy
    
    Returns:
        Tuple[float, float]: (latitude, longitude) or None if not found
    
    Example:
        >>> get_coordinates("Tsomgo Lake", "Sikkim")
        (27.93367, 88.58533)
    """
    try:
        # Build search query
        query = f"{place_name}, {region}" if region else place_name
        
        url = "https://nominatim.openstreetmap.org/search"
        params = {
            "q": query,
            "format": "json",
            "limit": 1,
        }
        
        headers = {
            "User-Agent": "TravelPlanner/1.0 (Geographic Itinerary Optimization)"
        }
        
        print(f"[GEOCODING] Fetching coordinates for: {query}")
        
        response = requests.get(url, params=params, headers=headers, timeout=5)
        response.raise_for_status()
        
        data = response.json()
        
        if data:
            lat = float(data[0]["lat"])
            lng = float(data[0]["lon"])
            print(f"[GEOCODING] Found: {query} -> ({lat:.4f}, {lng:.4f})")
            return lat, lng
        else:
            print(f"[GEOCODING] No results for: {query}")
            return None
            
    except requests.exceptions.Timeout:
        print(f"[GEOCODING ERROR] Timeout for: {place_name}")
        return None
    except requests.exceptions.RequestException as e:
        print(f"[GEOCODING ERROR] Failed to fetch coordinates for {place_name}: {e}")
        return None
    except (ValueError, IndexError, KeyError) as e:
        print(f"[GEOCODING ERROR] Invalid response format for {place_name}: {e}")
        return None


# ============================================================================
# DISTANCE CALCULATION (Haversine Formula)
# ============================================================================

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate great-circle distance between two coordinates using Haversine formula.
    
    Args:
        lat1, lon1 (float): First coordinate (latitude, longitude)
        lat2, lon2 (float): Second coordinate (latitude, longitude)
    
    Returns:
        float: Distance in kilometers
    
    Formula:
        d = 2 * R * arcsin(sqrt(sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlon/2)))
        where R = 6371 km (Earth's radius)
    
    Example:
        >>> calculate_distance(27.93367, 88.58533, 27.59533, 88.65363)  # Two Sikkim places
        45.2
    """
    # Earth's radius in kilometers
    R = 6371.0
    
    # Convert degrees to radians
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)
    
    # Calculate differences
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad
    
    # Apply Haversine formula
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))
    distance = R * c
    
    return distance


def calculate_pairwise_distances(places: List[Place]) -> List[List[float]]:
    """
    Calculate distance matrix between all places.
    
    Args:
        places (List[Place]): List of places with coordinates
    
    Returns:
        List[List[float]]: Distance matrix (n x n)
    
    Example:
        >>> places = [Place("A", 27.0, 88.0), Place("B", 27.5, 88.5)]
        >>> distances = calculate_pairwise_distances(places)
        >>> distances[0][1]  # Distance from place A to B
        55.8
    """
    n = len(places)
    distances = [[0.0] * n for _ in range(n)]
    
    for i in range(n):
        for j in range(i + 1, n):
            dist = calculate_distance(
                places[i].lat, places[i].lng,
                places[j].lat, places[j].lng
            )
            distances[i][j] = dist
            distances[j][i] = dist  # Symmetric matrix
    
    return distances


# ============================================================================
# CLUSTERING (Simple Greedy Approach)
# ============================================================================

def cluster_places_greedy(
    places: List[Place], 
    num_clusters: int, 
    max_distance_km: float = 30.0
) -> List[List[Place]]:
    """
    Cluster nearby places using greedy grouping algorithm.
    
    Algorithm:
    1. Start with first place as a cluster center
    2. Add nearby places (within max_distance) to the cluster
    3. When cluster is full or distance threshold exceeded, start new cluster
    4. Repeat until all places are assigned
    
    Args:
        places (List[Place]): All available places
        num_clusters (int): Target number of clusters (usually = num_days)
        max_distance_km (float): Max distance between places in a cluster
    
    Returns:
        List[List[Place]]: Grouped places by cluster
    
    Example:
        >>> places = [Place(...), Place(...), ...]
        >>> clusters = cluster_places_greedy(places, 3)
        >>> len(clusters)  # Returns 3 clusters
        3
    """
    if not places:
        return []
    
    if num_clusters <= 0:
        num_clusters = 1
    
    # Calculate pairwise distances
    distances = calculate_pairwise_distances(places)
    
    # Track which places are assigned
    assigned = [False] * len(places)
    clusters = []
    
    for _ in range(num_clusters):
        if all(assigned):
            break  # All places already assigned
        
        # Find first unassigned place as cluster center
        center_idx = next((i for i in range(len(places)) if not assigned[i]), None)
        if center_idx is None:
            break
        
        cluster = [places[center_idx]]
        assigned[center_idx] = True
        
        # Add nearby places to this cluster
        cluster_size = max(len(places) // num_clusters, 1)  # Target size per cluster
        
        for i in range(len(places)):
            if assigned[i]:
                continue
            
            # Check if place is close enough to any place in cluster
            is_close = any(
                distances[i][cluster_idx] <= max_distance_km
                for cluster_idx in range(len(places))
                if places[cluster_idx] in cluster
            )
            
            # Add if close and cluster isn't full
            if is_close and len(cluster) < cluster_size:
                cluster.append(places[i])
                assigned[i] = True
        
        clusters.append(cluster)
    
    # Assign any remaining unassigned places to nearest cluster
    for i in range(len(places)):
        if not assigned[i]:
            # Find nearest cluster
            nearest_cluster_idx = 0
            nearest_distance = float('inf')
            
            for c_idx, cluster in enumerate(clusters):
                for place_in_cluster in cluster:
                    for j in range(len(places)):
                        if places[j] == places[i]:
                            dist = distances[i][j]
                            if dist < nearest_distance:
                                nearest_distance = dist
                                nearest_cluster_idx = c_idx
            
            clusters[nearest_cluster_idx].append(places[i])
            assigned[i] = True
    
    print(f"[CLUSTERING] Created {len(clusters)} clusters from {len(places)} places")
    for idx, cluster in enumerate(clusters):
        print(f"  Cluster {idx + 1}: {len(cluster)} places")
    
    return clusters


# ============================================================================
# ROUTE OPTIMIZATION (Nearest Neighbor Algorithm)
# ============================================================================

def optimize_route_nearest_neighbor(
    places: List[Place], 
    distances: List[List[float]]
) -> List[Place]:
    """
    Optimize visiting order using Nearest Neighbor algorithm.
    
    Algorithm:
    1. Start at first place
    2. From current place, go to nearest unvisited place
    3. Repeat until all places visited
    
    This is a greedy heuristic - fast but not guaranteed to be optimal.
    Good for real-time itinerary generation.
    
    Args:
        places (List[Place]): Places to visit
        distances (List[List[float]]): Distance matrix
    
    Returns:
        List[Place]: Optimized visiting order
    
    Example:
        >>> places = [Place("A", 27.0, 88.0), Place("B", 27.5, 88.5), Place("C", 27.2, 88.3)]
        >>> distances = calculate_pairwise_distances(places)
        >>> optimized = optimize_route_nearest_neighbor(places, distances)
        >>> [p.name for p in optimized]
        ["A", "B", "C"]  # Or some optimized order
    """
    if not places:
        return []
    
    if len(places) == 1:
        return places
    
    # Create index mapping
    place_to_idx = {id(place): idx for idx, place in enumerate(places)}
    
    visited = [False] * len(places)
    route = [places[0]]
    visited[0] = True
    current_idx = 0
    
    while len(route) < len(places):
        # Find nearest unvisited place
        nearest_idx = -1
        nearest_distance = float('inf')
        
        for i in range(len(places)):
            if not visited[i] and distances[current_idx][i] < nearest_distance:
                nearest_distance = distances[current_idx][i]
                nearest_idx = i
        
        if nearest_idx == -1:
            break
        
        route.append(places[nearest_idx])
        visited[nearest_idx] = True
        current_idx = nearest_idx
    
    return route


# ============================================================================
# ITINERARY GENERATION
# ============================================================================

def generate_daily_itinerary(
    clusters: List[List[Place]], 
    num_days: int
) -> Dict[str, List[Dict]]:
    """
    Generate day-by-day itinerary from place clusters.
    
    Args:
        clusters (List[List[Place]]): Clustered places
        num_days (int): Number of days for the trip
    
    Returns:
        Dict[str, List[Dict]]: Day-wise itinerary
    
    Example:
        >>> itinerary = generate_daily_itinerary(clusters, 3)
        >>> itinerary["Day 1"]
        [{"destination": "Place 1", "timing": "9:00 AM", ...}, ...]
    """
    itinerary = {}
    
    # Generate itinerary for each day
    for day_num in range(1, min(num_days + 1, len(clusters) + 1)):
        cluster = clusters[day_num - 1]
        
        if not cluster:
            continue
        
        # Calculate distances within cluster for optimization
        if len(cluster) > 1:
            cluster_distances = calculate_pairwise_distances(cluster)
            optimized_cluster = optimize_route_nearest_neighbor(cluster, cluster_distances)
        else:
            optimized_cluster = cluster
        
        # Generate day details
        day_key = f"Day {day_num}"
        day_itinerary = []
        
        for place_idx, place in enumerate(optimized_cluster):
            # Estimate timing (rough: 3 hours per place including travel)
            start_time = 8 + (place_idx * 3)  # Start from 8 AM
            start_hour = start_time % 24
            end_hour = (start_time + 3) % 24
            
            day_itinerary.append({
                "destination": place.name,
                "timing": f"{start_hour:02d}:00 - {end_hour:02d}:00",
                "nearby_places": [],  # Placeholder for nearby attractions
                "stay": place.stay,
                "estimated_cost": place.estimated_cost,
                "description": place.description
            })
        
        itinerary[day_key] = day_itinerary
    
    # Fill remaining days if clusters < num_days
    for day_num in range(len(clusters) + 1, num_days + 1):
        itinerary[f"Day {day_num}"] = [
            {
                "destination": "Rest day / Shopping",
                "timing": "Flexible",
                "nearby_places": [],
                "stay": "Hotel",
                "estimated_cost": "₹1000-2000",
                "description": "Explore local markets or rest at hotel"
            }
        ]
    
    return itinerary


# ============================================================================
# MAIN ORCHESTRATION
# ============================================================================

def generate_optimized_itinerary(
    places_data: List[Dict],
    num_days: int,
    region: str = "India"
) -> Dict:
    """
    Main function to generate geographically optimized itinerary.
    
    Pipeline:
    1. Fetch coordinates for all places
    2. Cluster nearby places
    3. Optimize routes within each cluster
    4. Generate day-by-day itinerary
    
    Args:
        places_data (List[Dict]): List of places with {name, description, ...}
        num_days (int): Number of days for the trip
        region (str): Region/state for geocoding context
    
    Returns:
        Dict: Optimized itinerary with metadata
    
    Example:
        >>> places = [
        ...     {"name": "Tsomgo Lake", "description": "Beautiful lake"},
        ...     {"name": "Kanyam", "description": "Village trek"}
        ... ]
        >>> itinerary = generate_optimized_itinerary(places, 3, "Sikkim")
    """
    print(f"\n[ITINERARY] Starting optimization for {len(places_data)} places, {num_days} days")
    
    # Step 1: Fetch coordinates for all places
    places = []
    for place_data in places_data:
        coords = get_coordinates(place_data["name"], region)
        
        if coords:
            lat, lng = coords
            place = Place(
                name=place_data["name"],
                lat=lat,
                lng=lng,
                description=place_data.get("description", ""),
                estimated_cost=place_data.get("estimated_cost", "₹500-1000"),
                stay=place_data.get("stay", "Hotel/Guesthouse")
            )
            places.append(place)
        else:
            print(f"[WARNING] Could not fetch coordinates for: {place_data['name']}")
    
    if not places:
        raise ValueError("Could not fetch coordinates for any places")
    
    print(f"[ITINERARY] Successfully fetched coordinates for {len(places)} places")
    
    # Step 2: Cluster nearby places
    clusters = cluster_places_greedy(places, num_days, max_distance_km=30.0)
    
    # Step 3: Optimize routes and generate itinerary
    itinerary = generate_daily_itinerary(clusters, num_days)
    
    # Step 4: Calculate total trip distance and cost
    all_distances = calculate_pairwise_distances(places)
    total_distance = sum(sum(row) for row in all_distances) / 2  # Divide by 2 to avoid double counting
    
    result = {
        "plan": itinerary,
        "total_places": len(places),
        "total_distance_km": round(total_distance, 2),
        "clustering_info": {
            "num_clusters": len(clusters),
            "places_per_cluster": [len(c) for c in clusters]
        },
        "metadata": {
            "region": region,
            "num_days": num_days,
            "optimization_method": "Geographic clustering + Nearest neighbor routing"
        }
    }
    
    print(f"[ITINERARY] ✅ Optimization complete!")
    return result


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def estimate_travel_time(distance_km: float, terrain: str = "mountain") -> float:
    """
    Estimate travel time between two places.
    
    Args:
        distance_km (float): Distance in kilometers
        terrain (str): Type of terrain (mountain, plains, highway)
    
    Returns:
        float: Estimated travel time in hours
    """
    # Rough estimates based on terrain
    speeds = {
        "mountain": 20,    # 20 km/hr in mountains
        "plains": 40,      # 40 km/hr on plains
        "highway": 60      # 60 km/hr on highways
    }
    
    speed = speeds.get(terrain, 30)
    return distance_km / speed


def validate_places_data(places_data: List[Dict]) -> bool:
    """Validate that places data has required fields"""
    required_fields = ["name"]
    
    for place in places_data:
        if not all(field in place for field in required_fields):
            return False
    
    return True
