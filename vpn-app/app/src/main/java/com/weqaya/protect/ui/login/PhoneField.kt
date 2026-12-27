package com.weqaya.protect.ui.login

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowDropDown
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Teal500

/**
 * A phone field with a country selector — the app's answer to the old free-text
 * box that let a number normalise to the wrong account. The country's dial code
 * is chosen explicitly (Egypt by default), so the composed value is always an
 * unambiguous "+<code><national>". The national part is entered left-to-right,
 * the way a phone number reads, even though the rest of the app is RTL.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PhoneField(
    country: Country,
    national: String,
    onCountryChange: (Country) -> Unit,
    onNationalChange: (String) -> Unit,
    enabled: Boolean,
    isError: Boolean,
    modifier: Modifier = Modifier,
    imeAction: ImeAction = ImeAction.Next,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    label: Int = R.string.login_phone_label,
) {
    var sheetOpen by rememberSaveable { mutableStateOf(false) }

    // The field itself reads LTR (flag + code on the left, digits flowing right)
    // like every phone input the user has ever seen; the surrounding app stays
    // RTL, so the picker sheet below inherits the correct Arabic direction.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        OutlinedTextField(
            value = national,
            onValueChange = onNationalChange,
            modifier = modifier.fillMaxWidth(),
            enabled = enabled,
            isError = isError,
            singleLine = true,
            label = { Text(stringResource(label)) },
            placeholder = { Text(stringResource(R.string.login_phone_placeholder), color = Ink600) },
            leadingIcon = {
                CountryChip(country = country, enabled = enabled) { sheetOpen = true }
            },
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Phone,
                imeAction = imeAction,
            ),
            keyboardActions = keyboardActions,
            shape = ControlShape,
            colors = fieldColors(),
        )
    }

    if (sheetOpen) {
        CountryPickerSheet(
            selected = country,
            onDismiss = { sheetOpen = false },
            onPick = {
                onCountryChange(it)
                sheetOpen = false
            },
        )
    }
}

/** The tappable country trigger inside the field: flag, dial code, chevron. */
@Composable
private fun CountryChip(
    country: Country,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(enabled = enabled, onClick = onClick)
            .padding(start = 12.dp, end = 8.dp, top = 8.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        Text(text = country.flag, fontSize = 20.sp)
        Text(
            text = country.dial,
            style = MaterialTheme.typography.bodyLarge,
            fontWeight = FontWeight.SemiBold,
            color = Brand800,
        )
        Icon(
            imageVector = Icons.Rounded.ArrowDropDown,
            contentDescription = stringResource(R.string.login_select_country),
            tint = Ink600,
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CountryPickerSheet(
    selected: Country,
    onDismiss: () -> Unit,
    onPick: (Country) -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        Text(
            text = stringResource(R.string.login_select_country),
            style = MaterialTheme.typography.headlineSmall,
            color = Brand800,
            modifier = Modifier.padding(start = 24.dp, end = 24.dp, bottom = 8.dp),
        )
        var query by rememberSaveable { mutableStateOf("") }
        val found = remember(query) { findCountries(query) }
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            singleLine = true,
            placeholder = { Text(stringResource(R.string.login_search_country), color = Ink600) },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = Ink600) },
            shape = ControlShape,
            colors = fieldColors(),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp).padding(bottom = 8.dp),
        )
        if (found.isEmpty()) {
            Text(
                stringResource(R.string.login_no_country),
                style = MaterialTheme.typography.bodyMedium,
                color = Ink600,
                modifier = Modifier.padding(horizontal = 24.dp, vertical = 12.dp),
            )
        }
        LazyColumn(
            // Full height while searching, so the sheet doesn't jump with every letter.
            modifier = Modifier
                .fillMaxWidth()
                .fillMaxHeight()
                .padding(horizontal = 8.dp, vertical = 4.dp),
        ) {
            items(found, key = { it.code }) { c ->
                val active = c.code == selected.code
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 2.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .clickable { onPick(c) }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    Text(text = c.flag, fontSize = 24.sp)
                    Text(
                        text = c.name,
                        style = MaterialTheme.typography.bodyLarge,
                        color = Brand800,
                        modifier = Modifier.weight(1f),
                    )
                    Text(
                        // Isolated, or the plus sign jumps to the other end in Arabic.
                        text = "\u2066${c.dial}\u2069",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Ink600,
                        textAlign = TextAlign.End,
                    )
                    if (active) {
                        Icon(
                            imageVector = Icons.Rounded.Check,
                            contentDescription = null,
                            tint = Teal500,
                        )
                    }
                }
            }
        }
    }
}
