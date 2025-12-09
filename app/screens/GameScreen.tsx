```typescript
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  StatusBar,
  Alert,
  AppState,
  AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import GameEngine from '../components/GameEngine/GameEngine';
import { useGameState } from '../hooks/useGameState';
import { levels } from '../config/levels';

const { width, height } = Dimensions.get('window');

interface GameScreenProps {
  navigation: any;
  route: {
    params: {
      level: number;
      lives: number;
      coins: number;
    };
  };
}

// Initialize interstitial ad
const interstitial = InterstitialAd.createForAdUnitId(TestIds.INTERSTITIAL);

const GameScreen: React.FC<GameScreenProps> = ({ navigation, route }) => {
  const { level: initialLevel, lives: initialLives, coins: initialCoins } = route.params;
  
  const {
    gameState,
    updateScore,
    updateCoins,
    updateLives,
    updateLevel,
    pauseGame,
    resumeGame,
    resetGame,
  } = useGameState({
    initialLevel,
    initialLives,
    initialCoins,
  });

  const [isAdLoaded, setIsAdLoaded] = useState<boolean>(false);
  const [shouldShowAd, setShouldShowAd] = useState<boolean>(false);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  /**
   * Initialize interstitial ad and set up event listeners
   */
  useEffect(() => {
    const unsubscribeLoaded = interstitial.addAdEventListener(
      AdEventType.LOADED,
      () => {
        setIsAdLoaded(true);
      }
    );

    const unsubscribeClosed = interstitial.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        setIsAdLoaded(false);
        // Load next ad
        interstitial.load();
        
        // Continue with level progression after ad
        if (shouldShowAd) {
          handleLevelComplete();
          setShouldShowAd(false);
        }
      }
    );

    // Load the first ad
    interstitial.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeClosed();
    };
  }, [shouldShowAd]);

  /**
   * Handle app state changes (backgrounding, foregrounding)
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus): void => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground - resume if game was running
        if (gameState.status === 'paused') {
          // Don't auto-resume, let player manually resume
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // App going to background - pause game
        if (gameState.status === 'playing') {
          pauseGame();
        }
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [gameState.status, pauseGame]);

  /**
   * Save game progress to AsyncStorage
   */
  const saveGameProgress = useCallback(async (): Promise<void> => {
    try {
      const gameStats = {
        coins: gameState.coins,
        lives: gameState.lives,
        highScore: Math.max(gameState.score, gameState.highScore),
        currentLevel: gameState.level,
      };
      await AsyncStorage.setItem('gameStats', JSON.stringify(gameStats));
    } catch (error) {
      console.error('Error saving game progress:', error);
    }
  }, [gameState]);

  /**
   * Handle successful level completion
   */
  const handleLevelComplete = useCallback((): void => {
    const currentLevelConfig = levels[gameState.level - 1];
    const coinReward = currentLevelConfig?.coinReward || 20;
    
    // Award coins for completing level
    updateCoins(gameState.coins + coinReward);
    
    // Check if there are more levels
    if (gameState.level < levels.length) {
      // Progress to next level
      updateLevel(gameState.level + 1);
      Alert.alert(
        'Level Complete!',
        `Great job! You earned ${coinReward} coins.\nReady for Level ${gameState.level + 1}?`,
        [
          {
            text: 'Continue',
            onPress: () => {
              resetGame();
              saveGameProgress();
            },
          },
        ]
      );
    } else {
      // Game completed!
      Alert.alert(
        'Congratulations!',
        `You've completed all levels!\nFinal Score: ${gameState.score}\nTotal Coins: ${gameState.coins + coinReward}`,
        [
          {
            text: 'Return to Menu',
            onPress: () => {
              saveGameProgress();
              navigation.navigate('Menu');
            },
          },
        ]
      );
    }
  }, [gameState, updateCoins, updateLevel, resetGame, saveGameProgress, navigation]);

  /**
   * Handle game over scenario
   */
  const handleGameOver = useCallback((): void => {
    const newLives = gameState.lives - 1;
    updateLives(newLives);
    
    saveGameProgress();
    
    navigation.navigate('GameOver', {
      score: gameState.score,
      level: gameState.level,
      coins: gameState.coins,
      lives: newLives,
      isHighScore: gameState.score > gameState.highScore,
    });
  }, [gameState, updateLives, saveGameProgress, navigation]);

  /**
   * Handle player collision/death
   */
  const handlePlayerDeath = useCallback((): void => {
    // Show interstitial ad occasionally (not too aggressive)
    const shouldShowInterstitial = Math.random() < 0.3 && isAdLoaded; // 30% chance
    
    if (shouldShowInterstitial) {
      setShouldShowAd(true);
      interstitial.show();
    } else {
      handleGameOver();
    }
  }, [isAdLoaded, handleGameOver]);

  /**
   * Handle level completion with potential ad
   */
  const handleLevelCompleteWithAd = useCallback((): void => {
    // Show interstitial ad between levels (50% chance)
    const shouldShowInterstitial = Math.random() < 0.5 && isAdLoaded;
    
    if (shouldShowInterstitial) {
      setShouldShowAd(true);
      interstitial.show();
    } else {
      handleLevelComplete();
    }
  }, [isAdLoaded, handleLevelComplete]);

  /**
   * Handle coin collection
   */
  const handleCoinCollected = useCallback((coinValue: number): void => {
    updateCoins(gameState.coins + coinValue);
    updateScore(gameState.score + coinValue * 10); // Bonus points for coins
  }, [gameState.coins, gameState.score, updateCoins, updateScore]);

  /**
   * Handle score update
   */
  const handleScoreUpdate = useCallback((points: number): void => {
    updateScore(gameState.score + points);
  }, [gameState.score, updateScore]);

  /**
   * Handle pause button press
   */
  const handlePause = useCallback((): void => {
    if (gameState.status === 'playing') {
      pauseGame();
    } else if (gameState.status === 'paused') {
      resumeGame();
    }
  }, [gameState.status, pauseGame, resumeGame]);

  /**
   * Handle back button - pause game and show confirmation
   */
  const handleBackPress = useCallback((): void => {
    if (gameState.status === 'playing') {
      pauseGame();
    }
    
    Alert.alert(
      'Leave Game?',
      'Your progress will be saved. Are you sure you want to return to the menu?',
      [
        {
          text: 'Stay',
          onPress: () => {
            if (gameState.status === 'paused') {
              resumeGame();
            }
          },
          style: 'cancel',
        },
        {
          text: 'Leave',
          onPress: () => {
            saveGameProgress();
            navigation.navigate('Menu');
          },
        },
      ]
    );
  }, [gameState.status, pauseGame, resumeGame, saveGameProgress, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000033" />
      
      <View style={styles.gameContainer}>
        <GameEngine
          level={gameState.level}
          score={gameState.score}
          coins={gameState.coins}
          lives={gameState.lives}
          isPaused={gameState.status === 'paused'}
          onCoinCollected={handleCoinCollected}
          onScoreUpdate={handleScoreUpdate}
          onPlayerDeath={handlePlayerDeath}
          onLevelComplete={handleLevelCompleteWithAd}
          onPause={handlePause}
          onBackPress={handleBackPress}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000033',
  },
  gameContainer: {
    flex: 1,
    width: width,
    height: height,
  },
});

export default GameScreen;
```