```typescript
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  Alert,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

interface MenuScreenProps {
  navigation: any;
}

interface GameStats {
  coins: number;
  lives: number;
  highScore: number;
  currentLevel: number;
}

const MenuScreen: React.FC<MenuScreenProps> = ({ navigation }) => {
  const [gameStats, setGameStats] = useState<GameStats>({
    coins: 100, // Starting coins
    lives: 5,   // Starting lives
    highScore: 0,
    currentLevel: 1,
  });
  
  const [isLoading, setIsLoading] = useState<boolean>(true);

  /**
   * Load game statistics from AsyncStorage on component mount
   */
  useEffect(() => {
    loadGameStats();
  }, []);

  /**
   * Load saved game statistics from device storage
   */
  const loadGameStats = async (): Promise<void> => {
    try {
      const savedStats = await AsyncStorage.getItem('gameStats');
      if (savedStats) {
        const parsedStats: GameStats = JSON.parse(savedStats);
        setGameStats(parsedStats);
      }
    } catch (error) {
      console.error('Error loading game stats:', error);
      // Use default stats if loading fails
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Navigate to game screen with current level
   */
  const startGame = (): void => {
    if (gameStats.lives <= 0) {
      Alert.alert(
        'No Lives Left!',
        'You need lives to play. Purchase more lives or watch an ad to continue.',
        [
          { text: 'Buy Lives', onPress: handleBuyLives },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    navigation.navigate('Game', {
      level: gameStats.currentLevel,
      lives: gameStats.lives,
      coins: gameStats.coins,
    });
  };

  /**
   * Handle in-app purchase for lives
   */
  const handleBuyLives = (): void => {
    Alert.alert(
      'Purchase Lives',
      'Buy 5 lives for 50 coins?',
      [
        {
          text: 'Buy',
          onPress: async () => {
            if (gameStats.coins >= 50) {
              const newStats = {
                ...gameStats,
                lives: gameStats.lives + 5,
                coins: gameStats.coins - 50,
              };
              setGameStats(newStats);
              await AsyncStorage.setItem('gameStats', JSON.stringify(newStats));
              Alert.alert('Success!', 'You purchased 5 lives!');
            } else {
              Alert.alert('Insufficient Coins', 'You need 50 coins to buy lives.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  /**
   * Handle in-app purchase for coins
   */
  const handleBuyCoins = (): void => {
    Alert.alert(
      'Purchase Coins',
      'Choose a coin package:',
      [
        {
          text: '100 Coins - $0.99',
          onPress: () => processCoinPurchase(100, 0.99),
        },
        {
          text: '500 Coins - $3.99',
          onPress: () => processCoinPurchase(500, 3.99),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  /**
   * Process coin purchase (mock implementation)
   */
  const processCoinPurchase = async (coins: number, price: number): Promise<void> => {
    // In a real app, integrate with Google Play Billing
    try {
      // Mock purchase success
      const newStats = {
        ...gameStats,
        coins: gameStats.coins + coins,
      };
      setGameStats(newStats);
      await AsyncStorage.setItem('gameStats', JSON.stringify(newStats));
      Alert.alert('Purchase Successful!', `You received ${coins} coins!`);
    } catch (error) {
      Alert.alert('Purchase Failed', 'Please try again later.');
    }
  };

  /**
   * Show game statistics and achievements
   */
  const showStats = (): void => {
    Alert.alert(
      'Game Statistics',
      `High Score: ${gameStats.highScore}\nCurrent Level: ${gameStats.currentLevel}\nCoins: ${gameStats.coins}\nLives: ${gameStats.lives}`,
      [{ text: 'OK' }]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ImageBackground
      source={{ uri: 'https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=800' }}
      style={styles.background}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" backgroundColor="#000033" />
      
      <LinearGradient
        colors={['rgba(0,0,51,0.8)', 'rgba(0,0,102,0.9)']}
        style={styles.overlay}
      >
        <View style={styles.container}>
          {/* Game Title */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>SPACE</Text>
            <Text style={styles.subtitle}>RUNNER</Text>
            <Ionicons name="rocket" size={40} color="#FFD700" />
          </View>

          {/* Game Stats Display */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Ionicons name="heart" size={24} color="#FF6B6B" />
              <Text style={styles.statText}>{gameStats.lives}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="diamond" size={24} color="#FFD700" />
              <Text style={styles.statText}>{gameStats.coins}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="trophy" size={24} color="#4ECDC4" />
              <Text style={styles.statText}>{gameStats.highScore}</Text>
            </View>
          </View>

          {/* Main Menu Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.playButton} onPress={startGame}>
              <LinearGradient
                colors={['#4CAF50', '#45a049']}
                style={styles.buttonGradient}
              >
                <Ionicons name="play" size={24} color="white" />
                <Text style={styles.buttonText}>PLAY GAME</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton} onPress={showStats}>
              <Text style={styles.menuButtonText}>STATISTICS</Text>
            </TouchableOpacity>

            <View style={styles.purchaseContainer}>
              <TouchableOpacity style={styles.purchaseButton} onPress={handleBuyLives}>
                <Ionicons name="heart-outline" size={20} color="#FF6B6B" />
                <Text style={styles.purchaseText}>Buy Lives</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.purchaseButton} onPress={handleBuyCoins}>
                <Ionicons name="diamond-outline" size={20} color="#FFD700" />
                <Text style={styles.purchaseText}>Buy Coins</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* AdMob Banner */}
          <View style={styles.adContainer}>
            <BannerAd
              unitId={TestIds.BANNER} // Use your actual Ad Unit ID in production
              size={BannerAdSize.BANNER}
              requestOptions={{
                requestNonPersonalizedAdsOnly: true,
              }}
            />
          </View>
        </View>
      </LinearGradient>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000033',
  },
  loadingText: {
    color: 'white',
    fontSize: 18,
  },
  titleContainer: {
    alignItems: 'center',
    marginTop: 50,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFD700',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
    letterSpacing: 3,
  },
  subtitle: {
    fontSize: 32,
    fontWeight: '600',
    color: '#4ECDC4',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    letterSpacing: 2,
    marginBottom: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    paddingVertical: 15,
    marginVertical: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 5,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
  },
  playButton: {
    width: '80%',
    height: 60,
    borderRadius: 30,
    marginBottom: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 30,
  },
  buttonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  menuButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  menuButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  purchaseContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 20,
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  purchaseText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  adContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: 10,
  },
});

export default MenuScreen;
```