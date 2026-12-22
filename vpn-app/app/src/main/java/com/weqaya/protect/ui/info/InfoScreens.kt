package com.weqaya.protect.ui.info

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.login.HELP_URL
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Surface

@Composable
private fun InfoScaffold(title: String, onBack: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().background(Canvas)) {
        ScreenHeader(title, onBack)
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .navigationBarsPadding()
                .padding(horizontal = Gutter)
                .padding(top = 8.dp, bottom = 28.dp),
            content = content,
        )
    }
}

@Composable
private fun rememberOpenUrl(): (String) -> Unit {
    val context = LocalContext.current
    return { url -> runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } }
}

@Composable
fun FaqScreen(onBack: () -> Unit) {
    // What a worried user asks first, first: is it broken, then can you see me.
    val faqs = listOf(
        R.string.faq_q3 to R.string.faq_a3,
        R.string.faq_q4 to R.string.faq_a4,
        R.string.faq_q6 to R.string.faq_a6,
        R.string.faq_q5 to R.string.faq_a5,
        R.string.faq_q1 to R.string.faq_a1,
        R.string.faq_q2 to R.string.faq_a2,
    )
    // Index of the open item; -1 for none. Saveable so rotation doesn't collapse
    // what the user was reading.
    var expanded by rememberSaveable { mutableIntStateOf(0) }
    val open = rememberOpenUrl()

    InfoScaffold(stringResource(R.string.settings_faq), onBack) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            faqs.forEachIndexed { index, (question, answer) ->
                val isOpen = expanded == index
                Column(
                    Modifier
                        .fillMaxWidth()
                        .softShadow(CardShape)
                        .clip(CardShape)
                        .background(Surface)
                        .clickable(role = Role.Button) { expanded = if (isOpen) -1 else index }
                        .animateContentSize()
                        .padding(horizontal = 18.dp, vertical = 18.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            stringResource(question),
                            style = MaterialTheme.typography.titleMedium,
                            color = Brand800,
                            modifier = Modifier.weight(1f),
                        )
                        Spacer(Modifier.width(12.dp))
                        Icon(
                            if (isOpen) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                            contentDescription = null,
                            tint = Ink600,
                        )
                    }
                    if (isOpen) {
                        Spacer(Modifier.height(8.dp))
                        Text(stringResource(answer), style = MaterialTheme.typography.bodyLarge, color = Ink700)
                    }
                }
            }
        }
        Spacer(Modifier.height(20.dp))
        SecondaryButton(
            stringResource(R.string.settings_support),
            { open(HELP_URL) },
            icon = Icons.AutoMirrored.Rounded.Chat,
        )
    }
}

@Composable
fun AboutScreen(onBack: () -> Unit) {
    val open = rememberOpenUrl()
    InfoScaffold(stringResource(R.string.settings_about), onBack) {
        Column(
            Modifier.fillMaxWidth().padding(vertical = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Mascot(Mood.Wink, Modifier.height(120.dp))
            Spacer(Modifier.height(18.dp))
            Text(
                stringResource(R.string.about_body),
                style = MaterialTheme.typography.titleLarge,
                color = Brand800,
                textAlign = TextAlign.Center,
            )
        }
        WeqayaCard {
            Text(stringResource(R.string.about_how_title), style = MaterialTheme.typography.titleLarge, color = Brand800)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.about_how_body), style = MaterialTheme.typography.bodyLarge, color = Ink700)
        }
        Spacer(Modifier.height(20.dp))
        SecondaryButton(
            stringResource(R.string.about_website),
            { open("https://weekaya.com") },
            icon = Icons.Rounded.Language,
        )
    }
}
